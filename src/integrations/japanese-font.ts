import { createHash } from "node:crypto";
import { glob, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import type { AstroIntegration } from "astro";
import subsetFont from "subset-font";

// 日本語の本文フォント。英数字はInter(astro.config.mjsのfonts)が受け持ち、
// InterのfallbacksにこのFAMILYを並べて、Interに無い文字だけがこちらで表示される
export const FAMILY = "Zen Kaku Gothic New";

// サイトで使う太さ。600(見出しなど)はZen Kaku Gothic Newに無く、ブラウザが700を当てる
const WEIGHTS = {
	400: "400Regular/ZenKakuGothicNew_400Regular.ttf",
	500: "500Medium/ZenKakuGothicNew_500Medium.ttf",
	700: "700Bold/ZenKakuGothicNew_700Bold.ttf",
} as const;

// ページを開いてすぐ使う本文の太さだけ先読みする。
// 全部先読みするとInterや画像の読み込みと帯域を取り合う
const PRELOAD_WEIGHT = 400;

// devのフォント配信パス
const DEV_PREFIX = "/@japanese-font/";
const DEV_CSS_ID = "virtual:japanese-font.css";

const require = createRequire(import.meta.url);

function sourcePath(weight: keyof typeof WEIGHTS): string {
	return require.resolve(
		`@expo-google-fonts/zen-kaku-gothic-new/${WEIGHTS[weight]}`,
	);
}

const weights = Object.keys(WEIGHTS).map(Number) as (keyof typeof WEIGHTS)[];

function fontFace(weight: number, url: string, format: string): string {
	// swap: 読み込み中もシステムフォントで文字を出す。
	// 和文は全角幅で揃うので、差し替わっても行の折り返しはほぼ変わらない
	return `@font-face{font-family:"${FAMILY}";font-style:normal;font-weight:${weight};font-display:swap;src:url("${url}") format("${format}")}`;
}

// ビルド結果のテキスト(HTML・JS・CSS)に現れる文字を集める。
// JSも見るのは、アイランドがクライアントで出す文言(「コピーしました」など)がHTMLに無いため
async function collectText(files: string[]): Promise<string> {
	const chars = new Set<string>();
	for (const file of files) {
		const text = await readFile(file, "utf8");
		// 数値文字参照(&#x3042;など)は実体に戻して数える
		const decoded = text.replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code: string) =>
			String.fromCodePoint(
				code[0].toLowerCase() === "x"
					? Number.parseInt(code.slice(1), 16)
					: Number(code),
			),
		);
		for (const char of decoded) chars.add(char);
	}
	return [...chars].join("");
}

export function japaneseFont(): AstroIntegration {
	return {
		name: "japanese-font",
		hooks: {
			// devはサブセット化しない。ページを開くたびに全ページの文字を集め直すことになるため。
			// 元のTTFをそのまま配信し、ページのCSSに@font-faceを足す
			"astro:config:setup": ({ command, updateConfig, injectScript }) => {
				if (command !== "dev") return;
				updateConfig({
					vite: {
						plugins: [
							{
								name: "japanese-font-dev",
								resolveId: (id) => (id === DEV_CSS_ID ? `\0${id}` : undefined),
								load: (id) =>
									id === `\0${DEV_CSS_ID}`
										? weights
												.map((w) =>
													fontFace(w, `${DEV_PREFIX}${w}.ttf`, "truetype"),
												)
												.join("\n")
										: undefined,
							},
						],
					},
				});
				injectScript("page-ssr", `import "${DEV_CSS_ID}";`);
			},
			"astro:server:setup": ({ server }) => {
				server.middlewares.use(async (req, res, next) => {
					const match = req.url?.match(/^\/@japanese-font\/(\d+)\.ttf$/);
					const weight = Number(match?.[1]) as keyof typeof WEIGHTS;
					if (!(weight in WEIGHTS)) return next();
					res.setHeader("Content-Type", "font/ttf");
					res.end(await readFile(sourcePath(weight)));
				});
			},
			// ページを書き出したあとで、ページに現れる文字だけのフォントを作る。
			// ページの描画前に文字を集めないのは、記事のリンクカードの外部サイトのタイトルなど、
			// ソースに無くビルド時に決まる文字があるため
			"astro:build:done": async ({ dir: outDir, logger }) => {
				const files: string[] = [];
				for await (const file of glob("**/*.{html,js,css}", {
					cwd: outDir,
				})) {
					files.push(new URL(file, outDir).pathname);
				}
				const htmlFiles = files.filter((f) => f.endsWith(".html"));
				const text = await collectText(files);

				const faces: string[] = [];
				let preloadUrl = "";
				for (const weight of weights) {
					const subset = await subsetFont(
						await readFile(sourcePath(weight)),
						text,
						{ targetFormat: "woff2" },
					);
					// /_astro/*はimmutableでキャッシュされるため、中身のハッシュをファイル名に入れる。
					// 記事を足して文字が増えるとファイル名が変わる
					const hash = createHash("sha256")
						.update(subset)
						.digest("base64url")
						.slice(0, 8);
					const url = `/_astro/zen-kaku-gothic-new-${weight}.${hash}.woff2`;
					await writeFile(new URL(`.${url}`, outDir), subset);
					faces.push(fontFace(weight, url, "woff2"));
					if (weight === PRELOAD_WEIGHT) preloadUrl = url;
					logger.info(`${url} (${Math.round(subset.length / 1024)}kB)`);
				}

				// 各ページの<head>に直接書く。バンドル済みのCSS(/_astro/*.css)に足さないのは、
				// immutableでキャッシュされるファイルを、ファイル名を変えずに書き換えることになるため
				const head = `<link rel="preload" href="${preloadUrl}" as="font" type="font/woff2" crossorigin><style>${faces.join("")}</style>`;
				for (const file of htmlFiles) {
					const html = await readFile(file, "utf8");
					if (!html.includes("</head>")) continue;
					await writeFile(file, html.replace("</head>", `${head}</head>`));
				}
				logger.info(
					`${[...text].length} characters, ${htmlFiles.length} pages`,
				);
			},
		},
	};
}
