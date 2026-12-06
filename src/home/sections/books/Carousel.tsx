import type { JSX } from "@solidjs/web";
import { createSignal, onSettled, Repeat } from "solid-js";

type Props = {
	/** 項目の数。ドットの数になる */
	count: number;
	/** 見出し。ドットと同じ行に並べる（Astroの名前付きスロット heading） */
	heading?: JSX.Element;
	/** 項目。最適化された<Image>を使うため.astro側で描画して渡す */
	children?: JSX.Element;
};

// 横スクロールのカルーセルと、スクロール位置を示す見出しの行のドット
export default function Carousel(props: Props) {
	// SSRとハイドレート前の初期値はスクロール位置0の状態に合わせる
	const [active, setActive] = createSignal(0);
	// 測るまでは隠す。falseで始めないのは、カルーセルが画面幅に収まるときにハイドレートまで消えるはずのドットが見えるため
	const [hidden, setHidden] = createSignal(true);
	let carousel: HTMLDivElement | undefined;

	onSettled(() => {
		const el = carousel;
		if (!el) return;
		const count = props.count;

		// レイアウト測定は初回とカルーセルのサイズ変更時だけ行い、scrollハンドラでは読み取らない
		let maxScroll = 0;
		let step = 1;
		const measure = () => {
			maxScroll = el.scrollWidth - el.clientWidth;
			// 1項目分のスクロール量(項目の幅+gap)を、項目ではなくスクロール領域の寸法から求める。
			// 項目はAstroのスロットの要素(<astro-slot>)に包まれて届くため、子要素をたどると
			// Astroの内部構造に依存する
			const style = getComputedStyle(el);
			const content =
				el.scrollWidth -
				Number.parseFloat(style.paddingLeft) -
				Number.parseFloat(style.paddingRight);
			const gap = Number.parseFloat(style.columnGap) || 0;
			step = count > 0 ? (content + gap) / count : 1;
			setHidden(maxScroll <= 8);
		};

		// シグナルは同じ値ならDOMに書き込まないので、アクティブなドットが変わったときだけ属性が変わる
		const update = () => {
			const scrollLeft = el.scrollLeft;
			let next = Math.round(scrollLeft / step);
			if (scrollLeft >= maxScroll - 8) next = count - 1;
			setActive(Math.max(0, Math.min(count - 1, next)));
		};

		// マウント時点ではレイアウトが未確定なブラウザがある(iOS Firefoxで
		// スクロール不要と誤判定しドットが消えた)ため、observe直後の初回発火で
		// レイアウト確定後に測定する。URLバー開閉ではカルーセルの寸法は変わらない
		// ので発火せず、回転などで幅が変わったときだけ再測定される
		const observer = new ResizeObserver(() => {
			measure();
			update();
		});
		observer.observe(el);

		// スクロール中の更新は1フレーム1回に間引く
		let rafId = 0;
		const onScroll = () => {
			if (rafId) return;
			rafId = requestAnimationFrame(() => {
				rafId = 0;
				update();
			});
		};
		el.addEventListener("scroll", onScroll, { passive: true });

		return () => {
			observer.disconnect();
			el.removeEventListener("scroll", onScroll);
			cancelAnimationFrame(rafId);
		};
	});

	return (
		<>
			<div class="heading-row">
				{props.heading}
				<div
					class="dots"
					aria-hidden="true"
					data-hidden={hidden() ? "" : undefined}
				>
					<Repeat count={props.count}>
						{(i) => (
							<span class="dot" data-active={active() === i ? "" : undefined} />
						)}
					</Repeat>
				</div>
			</div>
			<div
				class="carousel"
				ref={(el) => {
					carousel = el;
				}}
			>
				{props.children}
			</div>
		</>
	);
}
