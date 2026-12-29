# Deploying hotdog.studio

`docker-compose.yml` in this folder runs the site. It is section 10.3 of the [design spec](../docs/superpowers/specs/2026-10-14-hotdog-studio-portfolio-design.md), and `tests/unit/deploy-compose.test.ts` holds it to that text, key for key. It publishes no port: the proxy reaches the container by its name, `hotdog-studio`, on port 8080 of the Docker network they share.

`npm run test:prod` starts the candidate with the confinement it reads from this file (`read_only`, `tmpfs`, `cap_drop` and `security_opt`), so a change to those changes what is tested. It passes over `image`, `container_name`, `restart` and `networks`, and any other key on the service stops it until it is taught what to do with it.

There are two ways to get an image onto a server:

1. **From a registry.** [The Jenkinsfile](../README.md#the-jenkinsfile) releases each build of `main` that passes and is not the weekly one: it pushes the image to a private registry as `<repository>:<version>` and then as `:latest`. The server follows `:latest` with a timer of its own, which pulls, starts the image under its version and waits until it is healthy. That timer and the compose file it uses are the server's, and are not in this repository. To set this way up elsewhere, give `image` in the compose file the registry's name of the image, `<registry>/<repository>:<version>`, because the file in this folder names one that was built on the machine. And let the timer act only when the digest of `:latest` has changed, so that it leaves the site alone between releases.
2. **Built where it runs.** `npm run verify` builds a release image on the Docker engine that runs the compose file in this folder, and `IMAGE_TAG` names it. [Which image](#which-image) and [Deploying](#deploying) are about this way.

The image has run on its server since 29 December 2026, the first way, behind the server's own compose file, and the site has been public at <https://hotdog.studio> since then, through the proxy and Cloudflare. What is said below of the proxy and of Cloudflare holds for both ways. The advice on Cloudflare and on caching comes from documentation, and only what is said below to have been seen has been tried. The order of what is left to do is in the [roadmap](../docs/superpowers/notes/2026-12-24-roadmap.md), and what was put off is in the [follow-ups note](../docs/superpowers/notes/2026-10-17-m1-followups.md).

The commands here are written for a POSIX shell, run from the root of the repository. In PowerShell a variable is set on a line of its own first, as the README shows under [Photos](../README.md#photos). For example:

```powershell
$env:TARGET_URL = 'https://hotdog.studio'
npm run test:prod
```

A variable set that way stays set for that window: a later `npm run test:prod` there would test the live site again, and an `IMAGE_TAG` set that way would go on overriding `deploy/.env`. This clears one, here `TARGET_URL`:

```powershell
Remove-Item Env:TARGET_URL
```

## What a real build needs

The real build must not ship placeholders, and it stops without some of what it reads:

- the job title, tagline, pitch and open-to-work message in `src/site.config.ts`;
- the bio, work history, skills, education and certificates of the About page, in `src/content/about.md`;
- the product pages, the side-project pages and the write-ups in `src/content/`: one that is not a draft and still holds a `TODO(thomas)` or a scaffold's prompt comment fails the content check;
- at least one photo album in `PHOTOS_DIR`, because the real build refuses to run with none;
- a CV only if the site is to offer one: a PDF that is safe to publish, in `public/cv/`, with `cv` in `src/site.config.ts` set to its path, `/cv/<name>.pdf`. Without one "Download CV" is shown switched off, and `npm run check:placeholders` notes that no CV is set and passes. Switching `openToWork.enabled` off hides only the hero's button: the About page shows its "Download CV" button whatever that says (the [About design](../docs/superpowers/specs/2026-12-25-about-and-side-projects-design.md), §4.5). With `cv` set and the file missing, `npm run check:placeholders` fails, and so does the link gate of `npm run test:prod`, on the link to it.

To run the image, the compose file needs the name of the proxy's network in `PROXY_NETWORK` (design spec §15). A release from Jenkins also needs the job's globals and a first version tag (the README, under [The Jenkinsfile](../README.md#the-jenkinsfile) and [Versions](../README.md#versions)).

## Which image

`IMAGE_TAG` names a tag of `hotdog-studio` that the Docker engine which runs the compose file already has: that file pulls nothing.

The image to run is a release image, `IMAGE_TAG=<n>`: a candidate that passed every gate, with the results of that run. It is given that tag once it has passed a test of its own as well. [`npm run verify`](../README.md#verify) makes one. It needs Node, the dependencies that `npm ci` installs, Docker, Chrome and Firefox (see the [prerequisites](../README.md#prerequisites)). Run it on one checkout, with `BUILD_NUMBER`, `GIT_COMMIT` and `PHOTOS_DIR` in the environment:

```
npm run verify
```

While a placeholder is left on a page, it stops at `npm run check:placeholders`; while `cv` names a file that is not in the build, at the link gate of `npm run test:prod` (see [What a real build needs](#what-a-real-build-needs)).

`<n>` is `BUILD_NUMBER`. `latest`, the file's default, goes with a build number that is a number, such as a date, or a version such as `0.2.0`. Without a build number the tag is `local`, and `latest` stays where it was. A run that stops before its last step has passed gives neither tag, so both stay where the last run that passed put them. Give every image that is deployed a `BUILD_NUMBER` of its own: a date such as `20261226` will do. A second build under a number already used, or under none, takes the tag for itself and leaves the earlier image without a name, and then there is nothing to roll back to. Set `PHOTOS_DIR` to your own photos: an image built from `PHOTOS_DIR=fixtures/photos` holds made-up photos and is never one to deploy. `npm run verify` refuses that folder for a build that would be tagged `latest`, and cannot tell a copy of it somewhere else from your own photos. It refuses to start while `TARGET_URL` is set, too. An image whose tag ends `-placeholders`, `-candidate` or `-untested` is never one to deploy either.

## Deploying

```
IMAGE_TAG=<tag> docker compose -f deploy/docker-compose.yml up -d
```

- `PROXY_NETWORK` is the Docker network that the proxy's own container is on. The default is `npm_default`. To list the networks:

  ```
  docker network ls
  ```

- `IMAGE_TAG` and `PROXY_NETWORK` can both live in `deploy/.env`, which Compose reads because it lies beside the compose file, and which git ignores.
- Compose names the project after the folder, `deploy`. Where another project on the machine lives in a folder of that name, add `-p hotdog-studio` to every `docker compose` command, straight after `compose`, so that the two are not taken for one.

## Nginx Proxy Manager

- Add a proxy host for `hotdog.studio` that forwards to `http://hotdog-studio:8080`.
- Redirect `www.hotdog.studio` to `hotdog.studio`.
- Use a Let's Encrypt certificate through the Cloudflare DNS challenge, or a Cloudflare Origin certificate.
- Leave its asset cache off, and add no header there. The container says how long each file is kept and sends the four security headers itself, on every answer. The advice about the cache comes from documentation and has not been tried.

## Cloudflare

- Set the SSL mode to Full (strict).
- Turn Always Use HTTPS on. It moves a visit over plain HTTP to HTTPS; HSTS reaches only a browser that has already come over HTTPS.
- Turn HSTS on. It is set here and not in the container, because TLS ends before the container. Turn it on once the site answers over HTTPS, and begin with a short max age, because Cloudflare's page on HSTS warns that a site whose HTTPS is taken away while HSTS is on cannot be reached until the max age has run out.
- Nothing has to be switched off for the pages. They are sent with `no-transform`, and Cloudflare then neither rewrites the e-mail addresses in them ([Email Address Obfuscation](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/)) nor adds its [JavaScript detections](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/javascript-detections/) script, whose inline part the site's policy would block.
- Set Browser Cache TTL to "Respect Existing Headers". Its default of four hours replaces a shorter time that the origin gives. Seen on 29 December 2026 with the default: the icons, the social picture and `robots.txt` came with `max-age=14400` instead of `no-cache`, and so did the 404 for a hashed file that is not there and the 404 for a photo that is not there. So a changed icon can show four hours late, and the caching checks of `npm run test:prod` against the live address name those files and answers until this is set.

Browser Cache TTL is a change from Cloudflare's defaults. Everything in this list is taken from Cloudflare's documentation (read 2026-12-25, and the two pages about `no-transform` on 2026-12-29), and only what is said to have been seen has been tried.

A deploy needs no purge: a file with a hash in its name does not change under that name, and everything else is `no-cache, no-transform`, which Cloudflare does not keep. The exception is a photo that has been encoded again. Its hash is of the original, so it keeps its address ([finishing design](../docs/superpowers/specs/2026-12-25-finishing-design.md), §5), and Cloudflare and a visitor may hold the older encoding for up to a year. Purge `/photos/` where that matters. A purge empties Cloudflare's copy only, and a browser that already has the file keeps it for its year. Until Browser Cache TTL is set, a browser may also keep an icon, or [either of the two 404s](#cloudflare), for four hours, which a purge does not change.

## After a deploy

The container should show as `(healthy)`. Its own health check asks for the front page. For a monitor outside there is `/healthz`, which answers 200 with `ok`, is never cached and writes no line in the log.

```
docker ps --filter name=hotdog-studio
```

The filter also lists a candidate that a test run left behind, whose name begins `hotdog-studio-candidate-`.

The first of these should print `ok`. The second should answer 200 with the four security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`), and the third 301 with a `location` of `/about`:

```
curl -s https://hotdog.studio/healthz
curl -sI https://hotdog.studio/
curl -sI https://hotdog.studio/about/
```

Then run the checks against the live site, from a checkout whose `dist/` is the build that was deployed:

```
TARGET_URL=https://hotdog.studio npm run test:prod
```

It needs Node and the dependencies that `npm ci` installs (see the [prerequisites](../README.md#prerequisites)), and no Docker. It runs the routing, header, caching and compression checks through both proxies. It skips the checks that look inside the container, the addresses that climb out of the site, gzip over HTTP/1.0, the 400 and the 204 for the missing summary. It stops at once if the home page it is served is not the one in `dist/`. Through the proxy and Cloudflare, with Browser Cache TTL at its default, everything has been seen to pass but the caching checks, which fail on [what that default changes](#cloudflare). Any other check that fails there may be the proxy's doing, and its name says where to look.

## Rolling back

Where the image came from a registry, start the version that ran before, from the registry. A timer that acts only on a changed digest leaves it in place until the next release. Stop the timer first if the next release must not replace it.

Where it was built on the server, to list the tags the machine has:

```
docker image ls hotdog-studio
```

Then start the one to go back to:

```
IMAGE_TAG=<previous> docker compose -f deploy/docker-compose.yml up -d
```

Where `IMAGE_TAG` is kept in `deploy/.env`, change it there too. A value given on the command line holds for that one command, and the next plain `up -d` would bring the newer image back.

Keep the last five release images. Remove an older one by its tag, and never with a prune, which takes other projects' images too:

```
docker image rm hotdog-studio:<n>
```

## Logs

```
docker logs hotdog-studio
```

nginx writes one line to the container's log for every request, and the health check adds one every thirty seconds. A visitor's line, in the base image's log format, holds the address that the proxy forwarded for them and the name their browser gives.

The compose file sets no limit, so the engine's logging driver decides how much is kept. To name the driver:

```
docker info --format '{{.LoggingDriver}}'
```

`json-file`, which Docker's documentation gives as the default, does no rotation and keeps everything; `local` keeps about 100 MB for a container. A change of the engine's default reaches only containers made after it. This is from Docker's documentation, read 2026-12-25. What the site's own server is set to do with its logs is not in this repository.

## How the container is confined

- The root file system is read-only.
- `/tmp` is in memory. nginx keeps its PID file and its temporary files there, and without it exits at once.
- Every capability is dropped.
- It can gain no new privileges.
- It runs as user 101.
- It listens on port 8080.
