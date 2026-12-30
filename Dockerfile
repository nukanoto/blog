# syntax=docker/dockerfile:1

# 出力は静的ファイルなので、ビルドは実行環境の CPU で 1 回だけ行う
FROM --platform=$BUILDPLATFORM oven/bun:1.3.13 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run check && bun run test && bun run build

FROM nginxinc/nginx-unprivileged:stable-alpine-slim
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
