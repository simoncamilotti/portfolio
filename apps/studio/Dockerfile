# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# Studio image. Build context: the repository root.
# The same image serves every environment: /config.js is generated at startup from the
# WEB_* variables (docker-entrypoint.sh).
ARG NODE_IMAGE=node:24.24.0-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
ARG NGINX_IMAGE=nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e

FROM ${NODE_IMAGE} AS build
ENV NX_DAEMON=false NX_NO_CLOUD=true LEFTHOOK=0
WORKDIR /repo
RUN corepack enable
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
# Not --offline: the supply-chain check (minimumReleaseAge) needs the registry metadata of every
# lockfile entry, which `pnpm fetch` does not keep; packages still come from the fetched store.
RUN pnpm install --prefer-offline --frozen-lockfile
RUN pnpm exec nx build studio

FROM ${NGINX_IMAGE} AS runtime
COPY apps/studio/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/studio/config.js.template /etc/app/config.js.template
COPY --chmod=755 apps/studio/docker-entrypoint.sh /docker-entrypoint.d/40-app-config.sh
# The entrypoint writes config.js next to the application: nginx (uid 101) owns the folder.
USER root
RUN rm -rf /usr/share/nginx/html/* && chown 101:101 /usr/share/nginx/html
USER 101
COPY --from=build --chown=101:101 /repo/apps/studio/dist /usr/share/nginx/html
EXPOSE 8080
