# Opticarm task environment — install pinned dependencies only.
# The platform places the repository at /app. This image must not copy or clone it.

FROM node:24-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN npm ci

ENV NODE_ENV=development \
    npm_config_fund=false \
    npm_config_audit=false

CMD ["node", "--version"]
