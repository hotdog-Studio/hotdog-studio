---
name: TTD-JUnit
tagline: University coursework in classic test-driven development.
summary: A small training-record manager in Java, written test first with JUnit as university coursework. I later taught test-driven development with it.
kind: Java coursework
repo: https://github.com/thomassouthcott/TTD-JUnit
licence: LGPL-3.0
stack: [Java, JUnit]
order: 2
cover: ./ttd-junit/cover.png
---

## What it does

It is a small training-record manager: employees, the training records they hold, and a manager that finds matching names, changes a name or an address and adds a qualification. It was university coursework in test-driven development, so what matters in it is the order the code was written in, more than what the program does.

At Cubic Transportation I used it as the worked example when I taught developers a test-driven workflow. It is also the repository that got me GitHub's Arctic Code Vault badge, for being in the 2020 archive.

## How it's built

There are three plain Java classes: `Employee`, `TrainingRecord` and `RecordManager`. Each was written test first, in the classic way: a failing test, then the least code that passes it, then tidying. The tests use JUnit 4 with Hamcrest matchers.

## How it's tested

The tests are the point of the repository. There are 39 in two classes: 27 on the employee and the training record, and 12 on the record manager, which include what it does when it is given nothing.
