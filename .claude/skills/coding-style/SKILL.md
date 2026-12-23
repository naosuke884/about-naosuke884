---
name: coding-style
description: このリポジトリのコード方針（コンポーネント配置・スタイリング・クライアントJSの使い分け（HTMLの機能・<script>・Solidアイランド）・ファイルのコロケーション）。コンポーネント・スタイル・クライアントJS・Solidコンポーネント（.tsx）を書く/編集する前に必ず読む。
---

# コード方針

about-naosuke884 — 自己紹介サイト。Astro 7 + TypeScript、Cloudflare（@astrojs/cloudflare）にデプロイ。全ページ静的（prerender）。状態を持つUIだけSolid 2.0のアイランドで書く。

- ディレクトリはページ(feature)単位で分ける: トップページ専用は `src/home/`、ブログ専用は `src/blog/`、複数ルートで使う実績のあるものだけ `src/components/` に置く。`src/pages/` はルーティングのみ
- ページ内の複数セクションで共有するコンポーネントは、そのページのディレクトリ直下の `components/` に置く（例: `src/home/components/Section.astro`）
- コンポーネントは複数箇所で再利用する必要が出てから `src/components/` に切り出す。それまではページのディレクトリ（`src/home/` / `src/blog/`）にコロケーションして可読性を優先する
- スタイリングは素のCSSで書く（Tailwind・daisyUIなどのCSSフレームワークは使わない）。1か所でしか使わないスタイルは使用元の `.astro` のスコープド `<style>` に書く
- `src/styles/` には `global.css` のみ置く。中身はテーマの色（`--color-*`）とトークン（`--text-*` など）、リセット、要素の既定スタイル、複数のコンポーネントで共有するクラス（`.text-heading`、`.btn`、`.row-list` など）に限る
- 色・文字サイズ・角丸は `global.css` のCSS変数を使い、値を直書きしない。テキストのトーンは `--color-base-content`（見出し）と `--color-muted`（本文・補足）の2段
- 子コンポーネント（`<Image>` やSVGのimportなど）が出力する要素はスコープが付かないため、`:global()` で当てる
- JSで見た目を切り替えるときはクラスではなく `data-*` 属性を付け外しし、見た目はCSS側で属性セレクタに当てる
- クライアントの振る舞いは次の順に検討し、足りる最初のもので書く
  1. 状態をJSで持たない振る舞いはHTMLの機能で書く（`<dialog>`・`commandfor`/`command`・`popover`・`<form method="dialog">` など。例: `home/sections/books/Books.astro` の表紙ボタンと感想メモのモーダル）
  2. コンポーネントが描画しないマークアップ（Markdown本文の表など）に機能を足すときは、コロケーションした `.ts` に書き、`.astro` の `<script>` から import して呼ぶ（例: `blog/table-modal.ts`）
  3. 状態を持ち、そのDOMを自分で描画するUIだけSolidのコンポーネント（`.tsx`）で書き、`.astro` からアイランドとして使う（例: `home/sections/books/Carousel.tsx`、`components/copy-link/CopyLink.tsx`）。静的な部分は `.astro` に残す
- アイランドは自分が描画していないDOMを探さない（`document.querySelector` / `getElementById` で外を探す、`Portal` で他のマークアップに差し込む、はしない）。状態を共有する要素は同じアイランドで描画し、アイランドに含めたい `.astro` の中身（`<Image>` など）は子要素や名前付きスロットで渡す（例: `Books.astro` の `<SectionHeading slot="heading">`）。自分の要素は `ref` で受ける
- Solidは2.0を使う。1.xやReactとAPIが違うので、`.tsx` を書く前に `node_modules/solid-js/skills/solid-2.0/SKILL.md` と `node_modules/solid-js/CHEATSHEET.md` を読み、記憶で書かない（例: `solid-js/web`・`solid-js/store`・引数1つの `createEffect`・`onMount`・`classList` は2.0に無い。DOM系は `@solidjs/web` から import する）。開発時のコンソールやテストに `[STRICT_READ_UNTRACKED]` のような診断コードが出たら、`node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md` で直し方を引く
- `client:*` は足りる範囲で最も遅いものを選ぶ。既定は `client:visible`、画面外でもすぐ使える状態にしたいものは `client:idle`、読み込み直後に操作されうるものだけ `client:load`。`client:only` はSSRされずレイアウトがずれるので使わない
- 状態はシグナル（`createSignal` / `createMemo`）で持ち、DOMを探して書き換えない。見た目の切り替えは状態から `data-*` 属性を出し分ける（例: `data-active={active() === i ? "" : undefined}`）
- Solidコンポーネントの出力にはAstroのスコープが付かない。CSSは使用元の `.astro` のスコープド `<style>` に書き、`.astro` 側の要素を起点に `:global()` で当てる（例: `.books :global(.dot[data-active])`）。起点の無い `:global(.dot)` だけのセレクタはサイト全体に漏れるので書かない。起点にできる要素が無ければ、`.astro` 側でアイランドを包む要素を置く
- `.astro` 側の要素とSolidの出力の間には `<astro-island>` などが挟まる。境界をまたぐセレクタは子孫結合子（空白）だけにし、`>`・`+`・`~`・`:first-child`・`:nth-child()` などはSolidの出力の中で完結する場合だけ使う（例: `.books > :global(.dot)` はマッチしない）
- `.tsx` から `.css` を import しない（CSS Modulesも使わない）。スコープ属性の分の詳細度が無くなり、`global.css` の `.btn` などと詳細度が並んで読み込み順で勝敗が変わるため。`class` をpropsで渡してもスコープ属性は付かないので、渡したクラスへのスタイルも `:global()` で当てる
- アイランドに `.astro` から渡すpropsはシリアライズできる値（文字列・数値・配列・プレーンなオブジェクトなど）に限る。関数は渡せない
- `.astro` の `<script>` にロジックを直書きしない。`.ts` ファイルに切り出してコロケーションし、`<script>` 内は import と関数呼び出しのみにする（Biomeはscriptタグ内を処理できないため）
- Solidコンポーネント・クライアントJS・SVGアイコンなどの関連ファイルは使用元の `.astro` とコロケーションする。関連ファイルが1〜2個なら同じディレクトリに `<使用元名か機能名>-<内容>.ts` のようにprefix付きで置き（例: `blog/table-modal.ts` / `blog/table-expand.svg`）、増えてきたら使用元ごとのディレクトリを掘ってまとめる（例: `home/sections/books/` に `Books.astro` / `Carousel.tsx` / `data.ts` / `memo.svg`。ディレクトリ内ではprefix不要）。Solidコンポーネントはファイル名をPascalCaseにする（例: `CopyLink.tsx`）
