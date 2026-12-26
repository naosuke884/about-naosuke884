---
title: 音声入力アプリのHandyを使ってみた
date: 2026-09-21
description: Linuxでも使える無料の音声入力アプリHandyを使ってみた。使い方や、選べる音声認識モデルについて。
author: human
emoji: 🎙️
externalUrl: https://handy.computer
---

音声入力に今まで触れてこなかったけど、ようやく重い腰が上がった。

[AQUA](https://aquavoice.com/ja)が有名そうなので使いたかったんだけど、僕の開発環境はLinuxで、AQUAにLinux版はなかった。

なので、次にAIにおすすめされたHandyを使ってみることにした。

使い方はこんな感じ。

1. ショートカットキーを押しながら話す
1. ショートカットキーを離す

で、喋った内容が入力される。  

音声認識に使うモデルはいろいろ選べる。
[使えるモデルの詳細はこちら](https://handy.computer/docs/models)。僕のマシンは性能がそこそこ良いので、OpenAI の Whisper Large v3 Turbo を使ってみてる。

料金は無料。ローカルの計算資源がある程度あればOK。
> Accessibility tooling belongs in everyone's hands, not behind a paywall. 

今まで音声入力を使ってこなかったからまだ使いどころに慣れてないけど、これから馴染ませていく。たぶん便利なはず、たぶん。
