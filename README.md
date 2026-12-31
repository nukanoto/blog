# ぬログ

[![publish](https://github.com/nukanoto/blog/actions/workflows/publish.yml/badge.svg)](https://github.com/nukanoto/blog/actions/workflows/publish.yml)

nukanoto のブログ <https://blog.nukanoto.net/> のソースです。

## 条件

- Bun 1.3.13 以降

## 使い方

```bash
bun install
bun run dev
```

## 記事の書き方

`src/content/posts/` に `.md` か `.mdx` を置きます。

```md
---
title: "タイトル"
date: 2026-01-01T12:00:00+09:00
description: "概要"   # 省略可
thumbnail: ./hello.png # 省略可
draft: true           # 省略可
---
```

- 脚注は `^[中身]` か `[^1]` で書けます
- 画像の下の行に `*キャプション*` を書くと、図の説明になります
- URL だけの行は埋め込みになります

## テスト

```bash
bun run check
bun run test
```

## デプロイ

GitHub Actions が `ghcr.io/nukanoto/blog` にイメージを公開します。コンテナは 8080 番で待ち受けます。
