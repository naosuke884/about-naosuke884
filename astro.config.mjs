// @ts-check

import cloudflare from "@astrojs/cloudflare";
import { satteri } from "@astrojs/markdown-satteri";
import solid from "@astrojs/solid-js";
import { transformerRenderIndentGuides } from "@shikijs/transformers";
import { defineConfig, fontProviders } from "astro/config";
import { defineHastPlugin } from "satteri";
import { markdownTablesPlugin } from "./src/blog/markdown-tables.ts";
import {
	FAMILY as JAPANESE_FONT_FAMILY,
	japaneseFont,
} from "./src/integrations/japanese-font.ts";

// 記事本文の外部リンクを別タブで開く
const externalLinksPlugin = defineHastPlugin({
	name: "external-links",
	element: {
		filter: ["a"],
		visit(node, ctx) {
			const href = node.properties?.href;
			if (typeof href === "string" && /^https?:\/\//.test(href)) {
				ctx.setProperty(node, "target", "_blank");
				ctx.setProperty(node, "rel", "noopener noreferrer");
			}
		},
	},
});

// https://astro.build/config
export default defineConfig({
	// OGP等の絶対URL生成に使う
	site: "https://hayashi-naoki.com",

	adapter: cloudflare({
		// 全ページ静的なのでランタイム変換(Cloudflare Images)ではなくビルド時に画像を変換する
		imageService: "compile",
		// prerenderをデフォルトのworkerdではなくNodeで実行する。
		// OG画像生成(og.png.ts)がネイティブモジュール(@resvg/resvg-js)を使うため。
		// 全ページ静的なので、workerdで動かない事故をビルドで検出できなくなるデメリットは実質ない
		prerenderEnvironment: "node",
	}),

	integrations: [solid(), japaneseFont()],

	image: {
		// 記事で紹介する外部サイトのog:image(src/blog/link-preview.ts)をビルド時に取り込む。
		// 紹介先は記事ごとに変わるのでホストは限定しない
		remotePatterns: [{ protocol: "https" }],
	},

	markdown: {
		// コードブロックをライト/ダーク両テーマに対応させる(切替CSSはblog/[slug].astro側)
		shikiConfig: {
			themes: { light: "github-light", dark: "github-dark" },
			// 行頭の字下げを1段ずつspan.indentに包む(縦線のCSSはblog/[slug].astro側)
			transformers: [transformerRenderIndentGuides()],
		},
		processor: satteri({ hastPlugins: [externalLinksPlugin, markdownTablesPlugin] }),
	},

	fonts: [
		{
			provider: fontProviders.google(),
			name: "Inter",
			cssVariable: "--font-inter",
			weights: ["400 700"],
			styles: ["normal"],
			subsets: ["latin"],
			// 日本語はInterに無いので、次の和文フォントで表示される。
			// 和文フォントはGoogle providerで読み込まず、ビルド時にサブセット化して自前で配信する
			// (src/integrations/japanese-font.ts)。Googleのunicode-range分割では、
			// サイトで使わない文字も含む塊ごと取りに行くことになるため
			fallbacks: [JAPANESE_FONT_FAMILY, "sans-serif"],
		},
	],

	vite: {
		// devの依存事前バンドルがネイティブモジュール(.node)を読もうとして失敗するため除外する。
		// アダプターはユーザーのexcludeをサーバー環境(ssr/prerender)に引き継ぐので、ここに書けば足りる
		optimizeDeps: { exclude: ["@resvg/resvg-js"] },
		// build/check(pre-commitフック含む)がデーモン稼働中のdevサーバーと
		// Viteキャッシュを共有すると無効化されて全リクエスト500になるため、
		// dev以外はキャッシュディレクトリを分離する
		cacheDir: process.argv.includes("dev")
			? undefined
			: "node_modules/.vite-tools",
	},
});
