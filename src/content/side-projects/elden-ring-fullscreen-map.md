---
name: Elden Ring Fullscreen Map
tagline: The Elden Ring wiki's interactive map, filling the window.
summary: A Chrome extension that opens the Elden Ring wiki's interactive map and hides the rest of the page, so that the map fills the window.
kind: Browser extension
repo: https://github.com/thomassouthcott/Elden-Ring-Fullscreen-Map
stack: [JavaScript]
order: 4
cover: ./elden-ring-fullscreen-map/cover.png
---

## What it does

Click the extension's icon and it opens the interactive map of the Elden Ring wiki at Fextralife. Then it hides the page around the map: the sidebar, the header, the navigation bar, the comments and the footer. What is left is the map, sized to the window. I wrote it in 2022.

## How it's built

It is a Chrome extension on Manifest V3, in two small scripts. A service worker opens the map when the icon is clicked. A content script, which runs on the map's page, hides the elements around the map and sizes the map to the window.

## How it's tested

It has no automated tests. It is two short scripts that depend on the markup of someone else's page, so the check is to click the icon and look. A change to the wiki's page can break it, and looking is also how I would find that out.
