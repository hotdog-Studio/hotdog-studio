# AIM screenshots

Taken on 24 December 2026 from AIM's own demo, running the published image of release 1.19.30 (commit 63cce3b).

The demo needs no hardware. Its card reader and camera are stand-ins, and so are the media servers that the screen labels "(fake)". Its thumbnails are generated test patterns, not photographs.

- Tool: a Playwright script driving Google Chrome, headless. The script is not in this repository; this note says what it did.
- Window: 1280 by 800 at a device scale of 2, which makes each picture 2560 by 1600 pixels. `dashboard-phone.png` is 390 by 844 at the same scale, which makes it 780 by 1688 pixels.
- Settings: light colour scheme, `en-GB`, reduced motion, signed in as the demo's user
- Each picture is the part of the page the window shows, not the whole page.

## To retake them

In a clone of the repository checked out at the tag `v1.19.30`, with Docker and Node 24:

```sh
docker pull ghcr.io/hotdog-studio/aim:1.19.30
corepack pnpm install
export AIM_DEMO_IMAGE=ghcr.io/hotdog-studio/aim:1.19.30
node scripts/demo.mjs up
node scripts/demo.mjs history
```

`history` is a scripted tour that fills the Jobs, Cards and Notifications pages. The demo answers at `http://127.0.0.1:8090`, and `docs/demo.md` in the repository gives its login.

- `job.png`: the page of the first successful import of the card "brackets", which was job 4 here.
- `cards.png`: the Cards page.
- `settings.png`: the Settings page, scrolled until the heading "Exporters" is 100 pixels below the top of the window.
- `dashboard.png` and `dashboard-phone.png`: the dashboard while the card "holiday" is importing. The tour has already imported that card, so plug it in again as a new copy:

```sh
node scripts/demo.mjs unplug
cp -r test/fixtures/demo-cards/holiday demo/reader/.plug-holiday
mv demo/reader/.plug-holiday demo/reader/holiday
```

`cp` without `-p` gives the files new times, so AIM takes them for new files and imports the card again. The demo's own `plug` command keeps the times, and would import nothing.

The import does not last long, so the script took these two pictures by itself. It kept the dashboard open at both sizes and asked the demo's `/api/state` for a running job of the card `demo-holiday`. While that job was copying, transforming or uploading, it took both pictures and waited 0.9 seconds before the next pair. The tenth pair was kept.

Stop the demo with `node scripts/demo.mjs down`.

Save each picture as a PNG with no metadata: no text chunk, EXIF, timestamp or colour profile. A unit test fails on a screenshot that carries any.
