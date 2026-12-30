# syntax=docker/dockerfile:1

# 出力は静的ファイルなので、ビルドは実行環境の CPU で 1 回だけ行う
FROM --platform=$BUILDPLATFORM oven/bun:1.3.13 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run check && bun run test && bun run build

FROM ghcr.io/static-web-server/static-web-server:2.44.4 AS server

# シェルもパッケージ管理もない土台に、静的配信用のサーバーと出力だけを置く
FROM gcr.io/distroless/static-debian13:nonroot
COPY --from=server /static-web-server /static-web-server
COPY sws.toml /etc/sws.toml
COPY --from=build /app/dist /public
EXPOSE 8080
ENTRYPOINT ["/static-web-server", "--config-file", "/etc/sws.toml"]
