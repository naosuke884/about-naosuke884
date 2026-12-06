import type { JSX } from "@solidjs/web";
import { createSignal, onSettled } from "solid-js";

type Result = "copied" | "failed";

type Props = {
	label: string;
	url: string;
	/** リンクのアイコン（Astroの名前付きスロット link-icon） */
	linkIcon?: JSX.Element;
	/** コピー後に入れ替えるチェックのアイコン（Astroの名前付きスロット check-icon） */
	checkIcon?: JSX.Element;
};

export default function CopyLink(props: Props) {
	// 表示中の結果。一定時間後に消し、アイコンとツールチップを元に戻す
	const [state, setState] = createSignal<Result>();
	// 結果ツールチップの文言は消すときに戻さない。stateから導くと、失敗後のフェードアウト中に「コピーしました」へ変わって見えるため
	const [lastResult, setLastResult] = createSignal<Result>("copied");
	let timer: number | undefined;

	onSettled(() => () => clearTimeout(timer));

	const copy = async () => {
		let result: Result = "copied";
		try {
			await navigator.clipboard.writeText(props.url);
		} catch {
			result = "failed";
		}
		setState(result);
		setLastResult(result);

		clearTimeout(timer);
		timer = window.setTimeout(() => setState(undefined), 1500);
	};

	// 失敗時はアイコンをチェックに切り替えず、ツールチップだけで結果を出す(CSSでdata-stateの値を見分ける)
	return (
		<div class="copy-link-state" data-state={state()}>
			<button
				type="button"
				class="btn btn-ghost btn-xs btn-circle"
				aria-label={props.label}
				onClick={copy}
			>
				{props.linkIcon}
				{props.checkIcon}
			</button>
			<span class="tip tip-hover" aria-hidden="true">
				リンクをコピー
			</span>
			<span class="tip tip-copied" aria-hidden="true">
				{lastResult() === "copied"
					? "コピーしました"
					: "コピーできませんでした"}
			</span>
			<span class="sr-only" role="status">
				{state() === "copied"
					? "リンクをコピーしました"
					: state() === "failed"
						? "リンクをコピーできませんでした"
						: ""}
			</span>
		</div>
	);
}
