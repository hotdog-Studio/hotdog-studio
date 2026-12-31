# The candidate image (spec §10.1): the built site, its nginx configuration and nothing else.
# The tag is a full version, never a moving one, and the digest holds it to the base that was
# tested: the tag's image index as it was on 2026-12-25, which names the image of every platform.

# The photo files are nearly the whole weight of the image and seldom change, so they are given a
# layer of their own, which a release with new pages neither pushes nor pulls again. This stage takes
# them out of the site, and an album's page stays where it is.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03 AS split
USER root
COPY dist/ /site/
# A layer is told apart by the bytes of its archive, which hold the time of every file and folder in
# it. Every build writes dist/ anew, so what goes into the photos' layer is given one fixed time.
RUN mkdir /photo-files && cd /site \
    && if [ -d photos ]; then \
         find photos -type f \( -name '*.avif' -o -name '*.webp' -o -name '*.jpg' \) -exec sh -c \
           'for file; do mkdir -p "/photo-files/${file%/*}" && mv "$file" "/photo-files/$file" || exit 1; done' sh {} +; \
       fi \
    && find /photo-files -exec touch -h -d @0 {} +

FROM nginxinc/nginx-unprivileged:1.30.6-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03

# First, straight after FROM. The servers keep their images in Docker's classic store, which knows a
# layer by itself together with everything under it: under the photos is the pinned base and nothing
# else, so no change to this file or to the site has them fetched again.
COPY --chmod=755 --from=split /photo-files/ /usr/share/nginx/html/

ARG VERSION=local
ARG REVISION=unknown

# These replace the base image's own, which describe nginx's image and not this site.
LABEL org.opencontainers.image.title="hotdog.studio" \
      org.opencontainers.image.description="The hotdog.studio site, as static files behind nginx" \
      org.opencontainers.image.url="https://hotdog.studio" \
      org.opencontainers.image.source="https://github.com/hotdog-Studio/hotdog-studio" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}"

# The base image's welcome page and error page are no part of the site, and go by name: the photos
# are beside them by now. They belong to root, and so from here does the server's configuration,
# which the base image gives to the server's own user: a server that can rewrite its configuration is
# held back only by a read-only root.
USER root
RUN rm /usr/share/nginx/html/index.html /usr/share/nginx/html/50x.html && chown -R root:root /etc/nginx
USER 101

# 755 on everything: a build on Windows and one on Linux then make the same image, and a strict
# umask on a build machine cannot leave a file that the server may not read.
COPY --chmod=755 docker/nginx/ /etc/nginx/conf.d/
COPY --chmod=755 --from=split /site/ /usr/share/nginx/html/

# The first check comes a second after the start, so a test run does not wait half a minute.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --start-interval=1s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1

# When the image was made, in place of when the base image was. Last, because it is new with every
# build: nothing above it then leaves the build cache for it.
ARG CREATED=unknown
LABEL org.opencontainers.image.created="${CREATED}"
