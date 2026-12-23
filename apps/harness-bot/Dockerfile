# Harness Bot 插件镜像
# The plugin ships plain JS — DSH loads plugin.js directly, there is no tsc build.
# The only build step is `build:assets`, which renders the skill pack in ../../skills
# into ./assets. Build context must be the repo root so that folder is reachable:
#   docker build -f apps/harness-bot/Dockerfile -t harness-bot .
FROM node:22-slim AS build
WORKDIR /repo
COPY skills ./skills
COPY apps/harness-bot/package.json apps/harness-bot/package-lock.json ./apps/harness-bot/
WORKDIR /repo/apps/harness-bot
RUN npm ci
COPY apps/harness-bot/scripts ./scripts
COPY apps/harness-bot/assets ./assets
# Renders ../../skills into ./assets and validates (kebab-case names, <64k chars,
# no leftover placeholders). Exits non-zero on any violation.
RUN npm run build:assets

FROM node:22-slim AS runtime
# git + ripgrep: the gates read the project repo and search the skill pack fast.
RUN apt-get update \
    && apt-get install -y --no-install-recommends git ripgrep bash ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /plugin
ENV NODE_ENV=production
# The built assets replace the placeholder ones committed to the repo, then the
# plugin source. DSH mounts this image (see cordis.patch.yml) and calls
# `apply(ctx)` on plugin.js — nothing listens on a port. The DSH peer deps
# (`@deepseek-ai/dsh-tools`) are injected by the host at load time, so they are
# intentionally not bundled here.
COPY --from=build /repo/apps/harness-bot/assets ./assets
COPY apps/harness-bot/plugin.js \
     apps/harness-bot/cordis.patch.yml \
     apps/harness-bot/package.json ./
COPY apps/harness-bot/src ./src/
USER node
# No EXPOSE and no CMD that serves: the host process (DSH) loads the plugin, the
# plugin does not run standalone.
