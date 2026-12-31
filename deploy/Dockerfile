# syntax=docker/dockerfile:1

# 出力は静的ファイルなので、ビルドは実行環境の CPU で 1 回だけ行う
FROM --platform=$BUILDPLATFORM oven/bun:1.3.13@sha256:87416c977a612a204eb54ab9f3927023c2a3c971f4f345a01da08ea6262ae30e AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run check && bun run test && bun run build

FROM nginx/nginx-unprivileged:mainline-alpine-slim@sha256:cc3bcf44f7965b903393e26c316d84b253471d26e62a85cb9c99d27e6f5a547c
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
