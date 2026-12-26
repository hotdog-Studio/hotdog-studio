# The CI image (design §6.1): Cypress's own image at the version the repository pins, with what
# WebKit needs and a Docker command line. Every Node stage of CI runs in it, and so does the visual
# gate on any machine, so that every picture is taken in this image and never by the machine's own
# browser and fonts. It is built on each machine: the base is named by its tag and what apt
# installs below has no versions, so two builds of it can differ (design §6.12).
FROM cypress/included:16.7.0

# WebKit's libraries, by the package that carries the browser. The Docker command line and its
# build plugin, so that the image scripts and the harness can drive the host's engine through its
# socket. The engine itself is never in here.
RUN apt-get update \
 && npx --yes --package=playwright-webkit@1.66.1 playwright install-deps webkit \
 && apt-get install -y --no-install-recommends docker-cli docker-buildx \
 && rm -rf /var/lib/apt/lists/*

# Nothing is reported to anybody. The last says which image this is, to the scripts that must run
# in it and to the record of where the visual baselines were made.
ENV ASTRO_TELEMETRY_DISABLED=1 \
    CYPRESS_CRASH_REPORTS=0 \
    CYPRESS_COMMERCIAL_RECOMMENDATIONS=0 \
    HOTDOG_CI_IMAGE=cypress/included:16.7.0

# A title of its own, so that the images a rebuild leaves without a tag can be found and removed.
LABEL org.opencontainers.image.title="hotdog.studio-ci"

WORKDIR /work
# The base image's entry point is Cypress itself. This image runs whatever it is given.
ENTRYPOINT []
CMD ["bash"]
