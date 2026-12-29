---
name: Fixture app
tagline: Fixture tagline for an open-source project.
summary: A made-up open-source project with a repository, a licence, a badge, extra links and three screenshots.
kind: Fixture desktop app
repo: https://github.com/example/fixture-app
licence: MIT
action:
  label: Open the fixture configurator page
  href: https://example.com/fixture-app
links:
  - label: Releases
    href: https://github.com/example/fixture-app/releases
  - label: Wiki
    href: https://github.com/example/fixture-app/wiki
stack: [TypeScript, Vitest]
badges:
  - label: release
    src: https://img.shields.io/badge/release-v1.2.3-blue
    href: https://github.com/example/fixture-app/releases/latest
    width: 100
screenshots:
  - src: ./fixture-app/wide.png
    alt: 'Fixture: the wide lead screenshot'
    caption: The lead screenshot, as wide as a desktop window.
  - src: ./fixture-app/second.png
    alt: 'Fixture: a second wide screenshot'
    caption: A second screenshot, the same shape as the lead.
  - src: ./fixture-app/tall.png
    alt: 'Fixture: a tall phone screenshot'
order: 2
---

## What it does

This fixture stands in for a project whose source is public.

## How it's built

It keeps one code sample, to prove that highlighting happens at build time.

```powershell
Install-Module -Name FixtureApp
## not a heading
```

### A sub-heading

A sub-heading must not count as a section.

## How it's tested

The fixture renders all three sections in order.
