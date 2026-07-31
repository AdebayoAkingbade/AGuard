FROM node:24-alpine AS deps
WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages packages
COPY apps/web apps/web
RUN pnpm install --frozen-lockfile=false

FROM deps AS build
RUN pnpm --filter @aguard/web build

FROM node:24-alpine
WORKDIR /workspace
ENV NODE_ENV=production
RUN corepack enable
COPY --from=build /workspace ./
EXPOSE 3000
CMD ["pnpm", "--filter", "@aguard/web", "start"]
