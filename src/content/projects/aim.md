---
name: AIM
tagline: Automatic Import Machine. Plug in a card and it copies and checks each new file.
summary: Imports photos, videos and audio from memory cards and cameras as soon as they are plugged in, copies them to the places you choose and checks every copy.
kind: Docker image and desktop app
repo: https://github.com/hotdog-Studio/aim
licence: MIT
action:
  label: Get the latest release
  href: https://github.com/hotdog-Studio/aim/releases/latest
links:
  - label: Wiki
    href: https://github.com/hotdog-Studio/aim/wiki
  - label: Container image
    href: https://github.com/hotdog-Studio/aim/pkgs/container/aim
stack:
  - TypeScript
  - Next.js
  - React
  - Fastify
  - SQLite
  - Electron
  - Docker
  - Vitest
  - Cypress
  - SonarQube
  - Jenkins
badges:
  - label: latest release
    src: https://img.shields.io/github/v/release/hotdog-Studio/aim?sort=semver
    href: https://github.com/hotdog-Studio/aim/releases/latest
    width: 110
screenshots:
  - src: ./aim/dashboard.png
    alt: 'The AIM dashboard during an import. A card named "holiday" is importing at 2.1 MB/s with 17 seconds left. Two folder destinations are done at 35 of 35 files, an rclone remote is at 27 of 35 and six more destinations are pending. Above it are three sources already imported, and below it a table of recent jobs.'
    caption: The demo that comes with AIM, part-way through importing a card. It needs no hardware. Its card reader and camera are stand-ins, and so are the media servers the screen labels "(fake)".
  - src: ./aim/job.png
    alt: 'The page of job 4, a successful import of the card "brackets": 40 files to import, 40 imported, none skipped or failed, 40 verified, 2.2 MB in 23 seconds. Two buttons open destination folders, and a grid shows the 40 thumbnails.'
    caption: A finished job in the demo. The thumbnails are generated test patterns, not photographs.
  - src: ./aim/cards.png
    alt: 'The top of the Cards page, which says it lists 20 cards. Five are shown in full, and the first line of a sixth. Each has a name, the kind of source (a card reader, a drop folder, an rclone remote or a camera), when it was last seen and how many imports and files it has had, with buttons to forget its history or delete it.'
    caption: The top of the list of cards and sources the demo has seen. The Nikon is its stand-in camera. AIM remembers what each destination has, so a card plugged in again copies nothing twice.
  - src: ./aim/settings.png
    alt: 'The Exporters section of the Settings page. A folder destination named "Photos (Year / Date)" writes to /import/photos, with a folder template of {YYYY}/{YYYY}-{MM}-{DD}, a filename template, and rows of tokens to click into a template.'
    caption: A folder destination in the demo's settings. Its folder template sets the dated folders that the copies are sorted into.
  - src: ./aim/dashboard-phone.png
    alt: 'The same dashboard on a phone-sized screen: the status line, three imported sources and the "holiday" card part-way through its import, with a line of progress for each of nine destinations.'
    caption: The demo's dashboard at the width of a phone.
order: 2
---

## What it does

Plug in a card and AIM copies every new file to the destinations you choose, such as a NAS folder, Immich or any rclone remote, and sorts them into dated folders. It checks every copy, and it remembers what each destination has, so a card plugged in again copies nothing twice. AIM never writes to a card.

It runs as a Docker image on Linux, or as a desktop app on Windows and on Linux. The Linux app is a single file, an AppImage, and there is one for x64 and one for arm64. Both desktop apps update themselves. AIM's web UI shows each import live.

## How it's built

AIM is four TypeScript packages: a worker that finds cards and imports them, a Next.js web app, an Electron shell for the desktop apps and a shared core. On Windows a C# console helper joins them. The Docker image runs two Node processes that share one SQLite file.

Most of AIM's code, tests and documentation were written by Anthropic's Claude models, working as coding agents under my direction. I set the goals, make the product decisions and check the behaviour on real hardware. The agents write the code and the tests and review each other's work. That is not a promise that I have read every line. The suites and gates below stand behind the code.

## How it's tested

Every push runs four layers of tests without hardware, using fake devices and generated cards:

- Unit tests in Vitest, for pure logic.
- Integration tests in Vitest with a real SQLite file, for the importer, exporters, migrations and the worker's HTTP API.
- Component tests in Cypress, for the web UI's components in isolation.
- End-to-end tests in Cypress against the built image, for whole flows such as a first run and a cancelled import.

The tests mock only the edges: system commands, the clock and `fetch`. Two more stages put real tools behind those fakes. One runs the suites that need rclone, restic, ffmpeg and the rest, and fails, never skips, when one is missing. Where the build host allows it, the other mounts exFAT, FAT32, NTFS and HFS+ images as loop devices, including a card pulled mid-copy. A nightly job adds an import into a real Immich server. Every build of `main` also starts the x64 AppImage on a real Ubuntu desktop, where it has to update itself from a test feed.

Every push also checks each page with axe-core, in light and dark, at desktop and phone sizes. Each push must then pass a SonarQube gate: no new issue, at least 80% coverage of new code and at most 3% duplication.

On 31 December 2026 the repository held 493 Vitest test files, 58 Cypress component specs and the 30 end-to-end specs every push runs.

Not covered: no test has a real camera behind it. The tests of the Windows app and the AppImages run on `main` and on request, not on every push. The arm64 image and the arm64 AppImage are built and started but not tested. The accessibility checks use no real screen reader and run in Chromium only.
