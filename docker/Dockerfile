FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    git \
    openssl \
    libssl3 \
    libicu72 \
    libkrb5-3 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN corepack enable

RUN pnpm config set store-dir /app/node_modules/.pnpm-store

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile

COPY . .

EXPOSE 5173

CMD ["pnpm", "dev", "--host", "0.0.0.0"]
