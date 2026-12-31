# ぬログ

[![publish](https://github.com/nukanoto/blog/actions/workflows/publish.yml/badge.svg)](https://github.com/nukanoto/blog/actions/workflows/publish.yml)

nukanoto のブログのソースです。

## 条件

- Bun 1.3.13 以降

## 使い方

```bash
bun install
bun run dev
```

## 記事の書き方

`src/content/posts/` に `.md` か `.mdx` を置きます。ファイル名が記事の id になります。

画像は `src/content/posts/assets/<記事id>/` に置き、`![説明](./assets/<記事id>/photo.png)` のように参照します。

```md
---
title: "タイトル"
date: 2026-01-01T12:00:00+09:00
description: "概要"   # 省略可
thumbnail: ./assets/hello/thumb.png # 省略可
draft: true           # 省略可
---
```

- 脚注は `^[中身]` か `[^1]` で書けます
- 画像の下の行に `*キャプション*` を書くと、図の説明になります
- `![説明](パス "=250x")` で、画像の幅を指定できます
- URL だけの行は埋め込みになります

## テスト

```bash
bun run check
bun run test
```

## 絵文字

[Twemoji](https://github.com/jdecked/twemoji) を使っています。画像のライセンスは CC-BY 4.0 です。

## デプロイ

GitHub Actions が `ghcr.io/nukanoto/blog` にイメージを公開します。コンテナは 8080 番で待ち受けます。
