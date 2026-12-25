# Deploying hotdog.studio

`docker-compose.yml` in this folder runs the site. It is section 10.3 of the [design spec](../docs/superpowers/specs/2026-10-14-hotdog-studio-portfolio-design.md), and `tests/unit/deploy-compose.test.ts` holds it to that text, key for key. It publishes no port: the proxy reaches the container by its name, `hotdog-studio`, on port 8080 of the Docker network they share.

`npm run test:prod` starts the candidate with the confinement it reads from this file (`read_only`, `tmpfs`, `cap_drop` and `security_opt`), so a change to those changes what is tested. It passes over `image`, `container_name`, `restart` and `networks`, and any other key on the service stops it until it is taught what to do with it.

Nothing has been deployed yet, so none of the steps for a deploy has been run. The order of what is left to do is in the [roadmap](../docs/superpowers/notes/2026-12-24-roadmap.md), and what was put off is in the [follow-ups note](../docs/superpowers/notes/2026-10-17-m1-followups.md).

The commands here are written for a POSIX shell, run from the root of the repository.

## Before the first deploy

The real build must not ship placeholders. The roadmap lists what it needs under [Step 4: what the first deploy needs from Thomas](../docs/superpowers/notes/2026-12-24-roadmap.md#step-4-what-the-first-deploy-needs-from-thomas):

- the tagline, pitch and open-to-work message in `src/site.config.ts`, and the LinkedIn URL;
- the CV as a public-safe PDF at `public/cv/thomas-southcott-cv.pdf`. Switching `openToWork.enabled` off hides only the hero's button: the About page shows its "Download CV" button whatever that says (the [About design](../docs/superpowers/specs/2026-12-25-about-and-side-projects-design.md), §4.5), and nothing checks that the file is there;
- the About page in `src/content/about.md`: your job titles and Cubic's dates, which are `TODO(thomas)` values the page shows; any points of interest from Volue, which has a one-line summary and no points; whether education belongs in the history; and the bio, work history and skills that Claude drafted, read and corrected;
- at least one photo album in `PHOTOS_DIR`, because the real build refuses to run with none;
- the side-project list in `src/content/side-projects.yaml`, read: Claude wrote three of its four descriptions;
- the `PROXY_NETWORK` name and the Jenkinsfile (design spec §9 and §15).

The deploy can go without Reel Raffle's product page and the Cypress write-up, which are written and left out of git until they have been read.

One warning from the follow-ups note: `/quality` describes all ten gates in the present tense. Until the gates of roadmap step 6 are built, a deployed `/quality` describes checks that do not run yet. Deploy after step 6, or trim the list for that deploy.

## Which image

`IMAGE_TAG` names a tag of `hotdog-studio` that the Docker engine which runs the compose file already has: nothing in this repository pushes or pulls one.

The file's default, `latest`, exists only once roadmap step 6 has built the release image. Until then the image to run is a candidate, `IMAGE_TAG=<n>-candidate`. These three commands make it and test it. Run all three on one checkout, with one `BUILD_NUMBER` and `GIT_COMMIT` in the environment:

```
npm run build
npm run image:candidate
npm run test:prod
```

`<n>` is `BUILD_NUMBER`. Without one, the tag is `local-candidate`. Build with `PHOTOS_DIR` set to your own photos. An image built from `PHOTOS_DIR=fixtures/photos` holds made-up photos and is never one to deploy.

## Deploying

```
IMAGE_TAG=<tag> docker compose -f deploy/docker-compose.yml up -d
```

- `PROXY_NETWORK` is the Docker network that the proxy's own container is on. The default is `npm_default`. To list the networks:

  ```
  docker network ls
  ```

- `IMAGE_TAG` and `PROXY_NETWORK` can both live in `deploy/.env`, which Compose reads because it lies beside the compose file, and which git ignores.
- Compose names the project after the folder, `deploy`. Where another project on the machine lives in a folder of that name, add `-p hotdog-studio` to every command, so that the two are not taken for one.

## Nginx Proxy Manager

- Add a proxy host for `hotdog.studio` that forwards to `http://hotdog-studio:8080`.
- Redirect `www.hotdog.studio` to `hotdog.studio`.
- Use a Let's Encrypt certificate through the Cloudflare DNS challenge, or a Cloudflare Origin certificate.
- Leave its asset cache off, and add no header there. The container says how long each file is kept and sends the four security headers itself, on every answer. The advice about the cache comes from documentation and has not been tried.

## Cloudflare

- Set the SSL mode to Full (strict).
- Turn HSTS on. It is set here and not in the container, because TLS ends before the container.
- Turn Email Address Obfuscation off. It rewrites the e-mail addresses in a page and adds a script of Cloudflare's own to it, on a site where most pages are tested to ship no script at all.
- Set Browser Cache TTL to "Respect Existing Headers". Its default of four hours replaces a shorter time that the origin gives.

The last two are changes from Cloudflare's defaults. They are taken from Cloudflare's documentation and have not been tried.

A deploy needs no purge: a file with a hash in its name does not change under that name, and everything else is `no-cache`, which Cloudflare does not keep. The exception is a photo that has been encoded again. Its hash is of the original, so it keeps its address ([finishing design](../docs/superpowers/specs/2026-12-25-finishing-design.md), §5), and Cloudflare and a visitor may hold the older encoding for up to a year. Purge `/photos/` where that matters.

## After a deploy

The container should show as `(healthy)`:

```
docker ps --filter name=hotdog-studio
```

The first of these should answer 200 with the four security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`), and the second 301 with a `location` of `/about`:

```
curl -sI https://hotdog.studio/
curl -sI https://hotdog.studio/about/
```

Then run the checks against the live site, from a checkout whose `dist/` is the build that was deployed:

```
TARGET_URL=https://hotdog.studio npm run test:prod
```

This runs the routing, header, caching and compression checks through both proxies. It skips the checks that look inside the container, the addresses that climb out of the site, gzip over HTTP/1.0, the 400 and the 204 for the missing summary. It stops at once if the home page it is served is not the one in `dist/`. It has never been run through a proxy: a check that fails there may be the proxy's doing, and its name says where to look.

## Rolling back

```
IMAGE_TAG=<previous> docker compose -f deploy/docker-compose.yml up -d
```

Keep the last five release images. Remove an older one by its tag, and never with a prune, which takes other projects' images too:

```
docker image rm hotdog-studio:<n>
```

## Logs

```
docker logs hotdog-studio
```

The health check asks for the home page every thirty seconds, and each time adds a line. The compose file sets no limit, so the engine's own log settings decide how much is kept.

## How the container is confined

- The root file system is read-only.
- `/tmp` is in memory. nginx keeps its PID file and its temporary files there, and without it exits at once.
- Every capability is dropped.
- It can gain no new privileges.
- It runs as user 101.
- It listens on port 8080.
