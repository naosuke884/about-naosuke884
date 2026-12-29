---
name: git-workflow
description: このリポジトリでgit commit・push・ブランチ作成・PR作成をするときのルール。コミットする前に必ず読む。
---

# Gitワークフロー

## ブランチ戦略

- 基本はmainに直接コミットしてpushする
- ただし、LinearでTodoステータスのissue（要件が明確なもの）の作業以外では勝手にcommit・pushしない。実装は作業ツリーの変更までにとどめ、ユーザーの確認・指示を待つ
- コミットは意味のある単位に分ける（機能追加・修正・雑務を1コミットに混ぜない）
- レビューしたい大きめの変更のみブランチを切ってPRを送り、**Squash merge** でマージする

## ブランチ命名規則（PRを送る場合）

- `feat/<内容>` — 機能追加
- `fix/<内容>` — バグ修正
- `chore/<内容>` — CI、設定、依存関係など雑務

## コミットメッセージ

- Conventional Commits形式（`<type>: <subject>`）で書く
  - typeは `feat` / `fix` / `docs` / `style` / `refactor` / `perf` / `test` / `build` / `ci` / `chore` / `revert` のいずれか
- subjectは日本語で書く

## コミット前の確認

git フックは使わないので、コミットする前に次を手で実行する。

1. ブログ記事（`src/blog/content/*.md`・`*.mdx`）を追加・変更したときは、`git add` した後に `node scripts/stamp-blog-dates.ts` を実行し、日付を書き込まれた記事を `git add` し直す
2. `npx biome check --fix .` を実行し、直された差分も `git add` する
3. `npx astro check` が通ることを確かめる
