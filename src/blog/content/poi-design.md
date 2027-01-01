---
title: 溜まらないメモ帳poiの紹介
date: 2026-12-23
updated: 2027-01-01
description: あとで片付けるメモを置いておき、消し忘れても30日で消えるメモアプリpoiについて紹介する
author: human
emoji: 🗒️
toc: true
---

[poi](https://poinote.app/) は、「溜まらないメモ帳」として作ったWebアプリです。

ふと思いついたことを、すぐメモしたいときがあります。書き留める先には、スマホのメモアプリ、LINEのKeepメモ、[Notion](https://www.notion.com/)などがあります。ただ、その多くはメモが消えずに残るので、思いつきのメモがたまっていき、あとで整理するのが面倒になります。

poiに書いたメモは30日で消えるので、あとの片付けを気にせず気軽に書き込めます。30日を待たずに整理したいときのために、タグ付け、タグでの絞り込み、ワンタッチでの削除もできます。

この記事では、poiの技術構成と、こだわった機能、今後やりたいことを紹介します。

## 技術スタック

以下が、poiで使われる主な技術です。

| 種別 | 技術 |
| --- | --- |
| 言語 | [TypeScript](https://www.typescriptlang.org/) 7 |
| 実行環境 | [Cloudflare Workers](https://developers.cloudflare.com/workers/)、[D1](https://developers.cloudflare.com/d1/)、[Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)（期限切れメモ定期物理削除用） |
| API | [Hono](https://hono.dev/) |
| 認証 | [Better Auth](https://better-auth.com/)（Google OAuth） |
| ORM | [Drizzle ORM](https://orm.drizzle.team/) |
| フロントエンド | [SolidJS](https://www.solidjs.com/) 2、[`@solidjs/router`](https://github.com/solidjs/solid-router)（ルーティング） |
| スタイリング | [CSS Modules](https://github.com/css-modules/css-modules) |
| Markdown関連 | [Lezer Markdown](https://code.haverbeke.berlin/lezer/markdown)（解析）、[CodeMirror](https://codemirror.net/) 6（エディタ） |
| PWA | [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/)（インストール、オフラインでの閲覧） |
| ビルド | [Vite+](https://viteplus.dev/) |
| 単体テスト・統合テスト | [Vitest](https://vitest.dev/)、[fast-check](https://fast-check.dev/)（プロパティベーステスト） |
| E2Eテスト | [e2e-inc/e2e](https://github.com/e2e-inc/e2e)、[`@axe-core/playwright`](https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright)（アクセシビリティ） |
| Lint・整形 | [Oxlint](https://oxc.rs/docs/guide/usage/linter)、[Oxfmt](https://oxc.rs/docs/guide/usage/formatter) |
| CI・CD | [GitHub Actions](https://github.com/features/actions)（自動検証、自動デプロイ、[Dependabot](https://docs.github.com/ja/code-security/dependabot)の自動マージ） |

フロントエンドは、はじめ[React](https://react.dev/)と[TanStack Router](https://tanstack.com/router)で書いていましたが、SolidJS 2が話題になっていたので興味本位で移行してみました（バンドルサイズがちょっと減りました）。
スタイリングも、最初はUIライブラリの[Mantine](https://mantine.dev/)を使っていましたが、表現の柔軟性を優先して、CSS Modulesで書く素のCSSに移行しました。

Web版とスマホ版と両方ほしいなと思い手軽にPWAを選んでいます。

テストは、fast-checkを使ったプロパティベーステストや、アクセシビリティのチェック付きのE2Eテストまで入れて、CIで回しています。

## システム構成

システム構成図は次のとおりです。

![poiのシステム構成図。ユーザーはブラウザ（PWA）のSolidJSのWebアプリを使う。WebアプリはCloudflareの静的配信からページを、WorkersのHono APIをAPIとして呼び、Service Workerは静的配信の内容をキャッシュしてオフライン閲覧に使う。WorkersはD1（SQLite）を読み書きし、毎時のCron TriggersがWorkersで期限切れのメモを削除する。Workersは外部サービスとして、ログインにGoogle（OAuth）、タイトル取得にリンク先のサイト、タグのアイコン選択にTypeSafe（Jev）を呼ぶ。GitHub Actionsがテストの後にCloudflareへデプロイする](./poi-design/poi-architecture-public.svg)

SPA構成になっているため、基本的には、最初のリクエストで静的アセットをダウンロードし、その後はクライアント側でルーティングを解決します。

Workersは、認証、DB処理、外部API呼び出しなどを担っています。

## ちょい機能紹介

### Jevでタグのアイコン勝手に決めてくれるやつ

以下のように、poiでは、メモにタグをつけることができます。

![タグのポップオーバー](./poi-design/tag-popover.png)

このタグのアイコンは、タグ作成時に、[TypeSafe](https://typesafe.ai)の分類モデルであるJevによって決められます。

Jevは複数のアイコンに対して、「入力されたタグ名にふさわしいアイコンである確率」を推定します。最も高い確率だったものが、そのタグのアイコンになります。

Jevは気になってたので、個人開発で使えてよかったです。

### メモのコピー機能

メモはワンタッチでコピーできます。また、タグ絞り込みされたメモ一覧全体をコピーすることもできます。

![メモの右上にある「コピー」ボタン](./poi-design/copy-one.png)

![「改善」タグで絞り込んだ一覧の右端にある「まとめてコピー」ボタン](./poi-design/copy-all.png)

後者の機能は、例えば、自作アプリを使っている時に見つけた改善ポイントをメモにためておき、あとで、まとめてコピーして、一気にAIにissue化させるみたいな使い方を想定しています。

最初からissueにしろよって思う方もいると思います。しかし、AIにissue化させようと思うと実装の兼ね合いで人間が判断をしなきゃいけないことが度々あります。そういう負荷を考えず、いったん「メモ」を残したい、というタイミングはあると思っていて、実際僕はこの感覚なので、poiでまず受けて、のちに一回のコピペで全部をissue化するフローは割と気に入っています。

### タグ選択のUI

機能というわけではないですが、スマホでタグを選ぶUIは少し工夫しました。

最初はドロップダウンで作っていましたが、スクロール位置によって出る場所が変わり、キーボードの裏に隠れたり、上が画面の外にはみ出したりしました。

そこで、画面の下からシートが出る形にしました。シートはキーボードのすぐ上に出るので、ドロップダウンのような隠れ方の心配がなくなりました。

![スマホでタグを選ぶ画面。画面の下から出たシートにタグの一覧が並び、シートはキーボードのすぐ上にある](./poi-design/tag-sheet-phone.png)

## 今後やってみたいなと思ってること

- マーケティング
- 未ログインユーザーでも使えるようにする
- DB関連のライブラリの移行

今、無料なのにユーザーがほぼいないのが寂しいので、マーケティングに取り組んでユーザーを増やす動きをしてみたいなと考えています。2個目の「未ログインユーザーでも使えるようにする」も、ユーザーを増やすための取り組みです。

3個目のライブラリ移行は、単純に技術的な好みで検討している内容になります。
SSoTをDB側に強く置く構成で技術を組みたいなと考えており、今使っているDrizzleでもそういった構成は可能だと思うんですが、[reylosql/reylo](https://github.com/reylosql/reylo)というライブラリがすごくスマートにそのあたりを扱っていて導入してみたいと考えています。
