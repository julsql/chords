FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
COPY packages ./packages
COPY apps ./apps
RUN npm ci && npm run build && npm prune --omit=dev

FROM node:26-slim
ENV NODE_ENV=production GRATTE_DB=/data/gratte.sqlite PORT=3000
WORKDIR /app
COPY --from=build /app ./
RUN mkdir /data && chown node /data
VOLUME /data
EXPOSE 3000
USER node
CMD ["node", "apps/api/src/main.ts"]
