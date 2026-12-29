# AGENTS.md

## 何をどこに書くか

- コードには How（どう実現するか）を書く
- テストコードには What（何を満たすべきか）を書く
- コミットログには Why（なぜこの変更をしたか）を書く
- コードコメントには Why not（なぜ他の方法を選ばなかったか）を書く

## issue管理

- issueはLinearで管理する（チーム: Hayashi Naoki `HAY`、プロジェクト: about-naosuke884）。GitHub Issuesは使わない

## dev container

開発環境は `dev-container/` にある。git と gh 以外のコマンドは、コンテナの中で実行する形で書いている（`.git` はコンテナでは読み取り専用）

- Astro の dev サーバー（:4321）は常駐している。ログは `.astro/dev.log`、止まっていたら `bash .claude/scripts/dev-server.sh` で起動し直す。wrangler dev / preview は :8787
- `data/` はリポジトリの外の `../data` を mount したもの。ホストからは `../data` を見る
- Playwright は `playwright-core` の `chromium.launch()` を使い、`http://localhost:4321/` を開く。playwright-core を上げた後に「Executable doesn't exist」で落ちたら `npx playwright-core install chromium`
- wrangler にログインし直すときは `npx wrangler login --device`（コンテナからはブラウザを開けず、ふつうの login のコールバックも届かないため）。表示された URL とコードをユーザーに伝え、ブラウザで承認してもらう
