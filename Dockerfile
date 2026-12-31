# 构建 Vite 前端产物。
FROM node:24-bookworm-slim AS web-build

RUN npm install --global pnpm@12.6.0

WORKDIR /app
COPY . .
RUN --mount=type=cache,target=/pnpm/store pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store
RUN pnpm --filter @infinite-canvas/web build

# 运行 Web 静态页面与服务端对象存储上传接口。
FROM node:24-bookworm-slim

WORKDIR /app
COPY --from=web-build /app/node_modules ./node_modules
COPY --from=web-build /app/packages/server ./packages/server
COPY --from=web-build /app/packages/model-runtime ./packages/model-runtime
COPY --from=web-build /app/packages/shared ./packages/shared
COPY --from=web-build /app/apps/web/dist ./web
COPY apps/web/docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

ENV WEB_ROOT=/app/web
EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "--import", "tsx", "packages/server/src/web-server.ts"]
