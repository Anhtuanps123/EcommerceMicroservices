# Dùng chung cho mọi service: docker build --build-arg APP=order-service -t ecommerce/order-service .
FROM node:24-slim AS base
# OpenSSL cho Prisma engine (generate / migrate)
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.10.1
WORKDIR /repo

# Build: cài deps của APP + packages/shared, generate Prisma (nếu có), build, tách node_modules production
FROM base AS build
ARG APP
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/${APP}/package.json apps/${APP}/
RUN pnpm install --frozen-lockfile --filter "${APP}..."
COPY packages/shared packages/shared
COPY apps/${APP} apps/${APP}
RUN if [ -f apps/${APP}/prisma/schema.prisma ]; then cd apps/${APP} && DATABASE_URL=postgresql://build pnpm prisma generate; fi
RUN pnpm --filter "${APP}..." build
RUN pnpm --filter "${APP}" deploy --prod --legacy /out

# Migrate (service có Prisma): docker build --target migrate ... → chạy prisma migrate deploy
FROM build AS migrate
ARG APP
WORKDIR /repo/apps/${APP}
CMD ["pnpm", "prisma", "migrate", "deploy"]

# Runtime: chỉ dist + node_modules production, chạy bằng user node
FROM node:24-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out .
RUN mkdir -p /app/uploads && chown node:node /app/uploads
USER node
CMD ["node", "dist/main.js"]
