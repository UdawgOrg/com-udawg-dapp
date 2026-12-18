# =============================================================================
# 🐳 Dockerfile — static export and assets-only image
# =============================================================================
# 📌 Purpose: build the Next.js static export, then ship only out/ in a
#    FROM scratch image. release.yml builds `--target assets` (kind: assets),
#    and `npm run deploy:static` in com-udawg-infra copies /out into the
#    app's read-only NGINX volume on com-udawg-edge-vps-1.
# Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
# SPDX-License-Identifier: Apache-2.0
# =============================================================================

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# 🚫 --ignore-scripts: prepare (Husky, git and gh setup) needs .devenv and a
#    git checkout, neither of which exists at this layer or matters in an image.
RUN npm clean-install --ignore-scripts
COPY . .
# 📈 NEXT_PUBLIC_ANALYTICS: release.yml passes --analytics, which sets 1 with
#    --build-arg (DAPP-05, D19). A local build leaves it empty, so no tracker.
ARG NEXT_PUBLIC_ANALYTICS=""
ENV NEXT_PUBLIC_ANALYTICS=$NEXT_PUBLIC_ANALYTICS
# D25: the production image reads mainnet; a dev build passes shasta.
ARG NEXT_PUBLIC_TRON_NETWORK=mainnet
ENV NEXT_PUBLIC_TRON_NETWORK=$NEXT_PUBLIC_TRON_NETWORK
ARG NEXT_PUBLIC_TRON_NODE_URL=""
ENV NEXT_PUBLIC_TRON_NODE_URL=$NEXT_PUBLIC_TRON_NODE_URL
RUN npm run build

FROM scratch AS assets
COPY --from=build /app/out /out
