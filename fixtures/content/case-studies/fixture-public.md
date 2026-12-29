---
title: Fixture public study
summary: A public fixture study with a repository link, status badges and a highlighted code sample.
source: public
repo: https://github.com/example/fixture-public
stack: [Playwright, TypeScript]
role: QA engineer
period: 2024–2025
order: 1
cover: ../projects/fixture-app/wide.png
badges:
  - label: tests
    src: https://img.shields.io/badge/tests-passing-brightgreen
    href: https://github.com/example/fixture-public/actions
    width: 90
---

## Context

This fixture stands in for a project whose source is public.

## Problem

The page tests need realistic sections to render.

## Test strategy

The fixture keeps one code sample to prove that highlighting happens at build time.

```ts
const retries: number = 0;
const baseUrl: string = 'http://localhost:4321';
## not a heading
```

## Stack

The fixture lists Playwright and TypeScript.

## Results

The fixture renders all six sections in order.

| Fixture suite | What the fixture suite is called                       | Result | Tests |
| ------------- | :----------------------------------------------------- | :----: | ----: |
| Unit          | `fixture_unit_suite_with_a_name_wider_than_any_phone`  | Passed |   707 |
| Browser       | `fixture_browser_suite_with_a_name_wider_than_a_phone` | Passed |   448 |

![Fixture: a diagram of three boxes joined by two lines](./fixture-public/diagram.svg)

### A sub-heading

A sub-heading must not count as a section.

## What I'd change

Nothing, because the fixture only exists for the tests.
