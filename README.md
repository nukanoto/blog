# ぬログ

https://blog.nukanoto.net/ のソースです。Astro + SolidJS + CSS Modules で作った静的サイトで、パッケージ管理と実行には [Bun](https://bun.sh/)を使います。

## コマンド

| コマンド | 内容 |
| --- | --- |
| `bun install` | 依存関係のインストール |
| `bun run dev` | 開発サーバー（下書きも表示） |
| `bun run build` | `dist/` に静的ファイルを出力（下書きは含まない） |
| `bun run preview` | ビルド結果の確認 |
| `bun run check` | 型チェック（`astro check`） |
| `bun run test` | テスト（`bun test`） |

AI エージェントのシェルから `bun run dev` を実行すると、Astro はサーバーをバックグラウンドで起動します。その場合は `bun run dev stop` で止めます。

## 記事の書き方

`src/content/posts/` に `.md` か `.mdx` を置きます。ファイル名が URL になります（`hello.md` → `/posts/hello/`）。

```md
---
title: "タイトル"
date: 2026-01-01T12:00:00+09:00
description: "一覧と OGP に出る概要"  # 省略すると本文の冒頭
image: ./hello.png                    # 省略するとタイトルから自動生成
draft: true                           # 開発サーバーでだけ表示
---

## 見出し
```

- 画像のすぐ下の行に `*キャプション*` を書くと、図の説明になります。
- 脚注は `本文^[中身]` か、GFM の `本文[^1]` と `[^1]: 中身` で書けます。
- 目次には `##` と `###` が出ます。`#` は目次に出ないので、本文の見出しは `##` から使ってください。
- `image` は記事ファイルからの相対パスです。2400×1260 に切り抜かれます。
- URL だけを 1 行で書き、前後を空行にすると、リンク先の OGP を使ったリンクカードになります。YouTube（`youtube.com/watch`、`youtu.be`）はプレーヤー、Speaker Deck はスライドを埋め込みます。文中のリンクと `[テキスト](URL)` は通常のリンクです。
- リンク先の情報はビルド時に取得します（`bun run build` は毎回取り直します）。取得できなければ、URL とドメインだけのカードになります。

`src/content/posts/draft-toc-sample.mdx` は目次などの表示確認用の下書きです。不要になったら削除してください。

## 外部媒体の設定

`src/config/external.ts` にユーザー ID を書くと、記事が日付順で一覧に混ざります（リンク先は元のサイト）。空欄の媒体は取得しません。

```ts
export const EXTERNAL_ACCOUNTS = {
  zenn: "",        // https://zenn.dev/<ここ>
  speakerdeck: "", // https://speakerdeck.com/<ここ>
};
```

ほかの RSS 2.0 / Atom の媒体は、同じファイルの `EXTRA_FEEDS` に追加します。

- 取得はビルド時だけです。**外部に新しく公開した内容は、再ビルドするまで反映されません。**
- 取得に失敗した媒体は警告を出して飛ばし、ビルドは続けます。その回の出力にはその媒体の記事が載らないので、ログを確認してください。
- サムネイルがない記事には、タイトルから画像を生成します。

## デプロイ

GitHub Actions（`.github/workflows/publish.yml`）が、型チェック、テスト、ビルドをしてから、nginx で静的ファイルを配るイメージを `ghcr.io/nukanoto/blog` に公開します（linux/amd64 と linux/arm64）。コンテナは非 root で動き、**8080 番**で待ち受けます。

| タグ | 内容 |
| --- | --- |
| `sha-<コミット>` | コミットごと。ArgoCD ではこれを指定する |
| ブランチ名 | そのブランチの最新 |
| `latest` | `main` の最新 |

埋め込みと外部媒体の内容はイメージのビルド時に取得します。更新するには、Actions の画面から実行し直してください。

依存関係とベースイメージは [Renovate](https://docs.renovatebot.com/) が更新します（`renovate.json`）。公開から3日たった版の PR を作り、型チェック、テスト、ビルドが通れば自動でマージします。

手元で確かめる場合:

```sh
docker build -t blog . && docker run --rm -p 8080:8080 blog
```

## 構成

- `src/config/` サイト名、リンク、外部媒体
- `src/content/posts/` 記事
- `src/components/` `Toc.tsx`（目次）が SolidJS の island。`PostList.astro` は一覧の表示
- `src/lib/` 記事の整形、埋め込み、脚注、外部フィード、OG 画像
- `src/scripts/` 記事ページで動くスクリプト（コピーボタン、見出しのリンク）
- `tests/` テストとフィードの fixture

色は `src/styles/global.css` の CSS 変数です。OG 画像の色は `src/lib/og.ts` に別に持っています。
