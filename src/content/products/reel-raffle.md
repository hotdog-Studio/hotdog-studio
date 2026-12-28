---
name: Reel Raffle
tagline: 'Runs a film club: everyone adds films, one is drawn, you watch and review it.'
summary: A free web app that runs a film club. Every member adds films to the hat, one is drawn, and the club watches it and reviews it together.
kind: Web app
action:
  label: Open reelraffle.org
  href: https://reelraffle.org
links:
  - label: How it works
    href: https://reelraffle.org/how-it-works
  - label: Features
    href: https://reelraffle.org/features
stack:
  - Next.js
  - React
  - TypeScript
  - PostgreSQL
  - Redis
  - Docker
  - Jest
  - Cypress
  - Testcontainers
  - SonarQube
  - Jenkins
screenshots:
  - src: ./reel-raffle/home.png
    alt: "Reel Raffle's home page. The heading reads 'Movie night, settled by the reel.' Below it are buttons to create an account and to log in, and three cards: Drop films in the hat, Draw a winner, Review together."
    caption: The home page, signed out. The app itself is behind a login, so these pictures are of its public pages.
  - src: ./reel-raffle/how-it-works.png
    alt: "The 'How Reel Raffle works' page: five numbered steps, from starting or joining a club to reviewing the film, above a 'Start a club' button."
    caption: How a round goes, in five steps.
  - src: ./reel-raffle/features.png
    alt: "The 'Everything a film club needs' page: lists of what the hat, the draw, reviews and a club can do. The draw's list has four ways to pick a winner: random, weighted, round robin and best taste."
    caption: The features page, with the ways a winner can be drawn.
order: 1
---

## What it does

Reel Raffle runs a film club. Each member adds up to three films, and by default nobody sees anyone else's picks until the draw. One film is drawn. Everyone watches it, rates it in half stars and writes a review, and a posted review cannot be changed.

A club chooses how the winner is drawn: at random, weighted towards members who rarely win, round robin, or "best taste", which favours members whose picks earned good reviews. The draw can also run on a schedule.

It is free and runs in a browser. Film data and posters come from TMDB.

## How it's built

Reel Raffle is a Next.js app in TypeScript on PostgreSQL, shipped as a Docker image. Access control lives in the database, not in application code: tables carry row-level security, and the app connects as a role that cannot read or write a row it has not been granted.

Jenkins gives every green build a version number, and a green build of the development branch is promoted and deployed automatically.

The repository's first commit is from July 2024. Since May 2026 I have built it with Claude Code, Anthropic's coding assistant, working under my direction: on 10 November 2026, 878 of its 1,455 commits carried its co-author line.

## How it's tested

The pipeline runs these suites:

- Unit tests in Jest for the logic and the components, with sign-in and data mocked.
- Database specs against a real PostgreSQL in a container, run as the app's own unprivileged role. They are the proof of the access rules: a matrix of reads and writes, and attempts at forging, repointing and escalation that must be refused.
- Integration tests in Jest against a real Redis and database, in containers.
- Accessibility checks with axe in jsdom, where only a new violation fails.
- Component tests in Cypress, in a real browser, for the editor and widgets.
- End-to-end tests in Cypress against the built Docker image, with PostgreSQL, Redis, nginx and a mail catcher in containers. They log in through the real pages.

Almost every end-to-end test carries a requirement id from a requirements document, and the specs go through page objects for most of what they do. A SonarQube quality gate follows, and anything but a pass fails the build.

On 10 November 2026 the repository held 319 Jest test files, 42 database spec files, 79 Cypress component specs and the 62 end-to-end specs the pipeline runs.

Not covered: the end-to-end tests run at one desktop window size, so a fault on a phone is caught by my using it, not by the build. The Cypress suites retry a failed test, up to three times for the rich text editor's. The end-to-end tests add nothing to the coverage figure, and the unit tests' 80% gate leaves out the database layer and the editor's interface. The pipeline takes about an hour.
