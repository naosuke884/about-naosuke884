#!/bin/bash
# Astro devサーバーを起動する。
# Astro 7のdevサーバーはデーモンとして起動し、ログは自身が .astro/dev.log に書く
# (AIエージェントから実行したときだけ自動でデーモンになるので、--background で明示する。
# dx 経由やコンテナの起動コマンドからだとエージェントと判定されず、前面で動いてしまう)。
# 既に起動済みなら "already running" を表示して何もしない(終了コード0)。
# 停止は `npx astro dev stop`。
# NOTE: npm run build を実行するとdevサーバーが停止する。
#       ビルド後は必ずこのスクリプトを再実行してdevサーバーを起動すること。
cd "$(dirname "$0")/../.."
# Claude Code をホストで動かし Node は dev container にだけある環境(dev-container/ 参照)では、
# dx でコンテナの中でこのスクリプトを動かす
if ! command -v npm >/dev/null 2>&1 && command -v dx >/dev/null 2>&1; then
	exec dx bash .claude/scripts/dev-server.sh
fi
# `astro dev status` は起動していなくても終了コード0なので、出力で判定する
if npx astro dev status 2>/dev/null | grep -q '^Dev server running'; then
	echo "Astro dev server is already running"
	exit 0
fi
npm run dev -- --background
