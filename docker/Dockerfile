# The candidate image (spec §10.1): the built site, its nginx configuration and nothing else.
# The tag is a full version, never a moving one. Its digest when it was chosen, 2026-12-25:
# sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
FROM nginxinc/nginx-unprivileged:1.30.6-alpine

ARG VERSION=local
ARG REVISION=unknown

# The first four replace the base image's own, which describe nginx's image and not this site.
LABEL org.opencontainers.image.title="hotdog.studio" \
      org.opencontainers.image.description="The hotdog.studio site, as static files behind nginx" \
      org.opencontainers.image.url="https://hotdog.studio" \
      org.opencontainers.image.source="https://github.com/hotdog-Studio/hotdog-studio" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}"

# The base image's welcome page and error page are no part of the site. They belong to root.
USER root
RUN rm -rf /usr/share/nginx/html/*
USER 101

# 755 on everything: a build on Windows and one on Linux then make the same image, and a strict
# umask on a build machine cannot leave a file that the server may not read.
COPY --chmod=755 docker/nginx/ /etc/nginx/conf.d/
COPY --chmod=755 dist/ /usr/share/nginx/html/

# The first check comes a second after the start, so a test run does not wait half a minute.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --start-interval=1s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
