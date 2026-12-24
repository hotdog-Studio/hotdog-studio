# Open Macro Builder screenshots

Taken on 24 December 2026 from release 1.0.10 (commit 217467d on `develop`), with the configurator served from a clean clone by its own development server.

- Tool: a Playwright script driving Google Chrome 159, headless. The script is not in this repository; this note says what it did.
- Window: 1440 by 900 at a device scale of 2, which makes each picture 2880 by 1800 pixels. At 1280 wide the header wraps onto a second line, so the window is wider than that.
- Settings: `en-GB`, reduced motion. The app has a dark interface whatever the colour scheme.
- Each picture is the part of the page the window shows, not the whole page. The pointer is moved to the top left corner first, so nothing is shown hovered.

`overlay.png` is different. It is `img/showcase.png` from the product's repository, copied unchanged: a capture of the real overlay on a desktop, 879 by 548 pixels. It was not retaken.

## To retake them

In a clone of the repository at that commit:

```sh
cd configurator
npm install
APP_VERSION=1.0.10 node node_modules/vite/bin/vite.js --host localhost --port 5199 --strictPort
```

`APP_VERSION` is the build's own variable for the version, so no file is changed.

The configurator works on a folder that the browser's folder picker hands it, and a headless browser has no picker. So one thing is replaced: `window.showDirectoryPicker` returns an empty folder named `Open-Macro-Builder` in the browser's own private file system. Everything after that is the app's own doing.

In Playwright that is an init script on the browser context, added before the page is opened:

```js
await context.addInitScript(() => {
  window.showDirectoryPicker = async () =>
    (await navigator.storage.getDirectory()).getDirectoryHandle('Open-Macro-Builder', {
      create: true,
    });
});
```

1. Open `http://localhost:5199/` and choose "Open folder", then "Set up", then "Edit a copy in local/", then "AutoHotkey". Tick "PowerShell" as well.
2. `pad-shape.png`: the Pad shape tab, with the key F22 selected.
3. `layers.png`: the Layers tab, with the Chrome key selected.
4. `macros.png`: the Macros tab and the Chrome layer, with the key F15 selected.
5. `commands.png`: the Commands tab, with the file `media` open.

Save each picture as a PNG with no metadata: no text chunk, EXIF, timestamp or colour profile. A unit test fails on a screenshot that carries any.
