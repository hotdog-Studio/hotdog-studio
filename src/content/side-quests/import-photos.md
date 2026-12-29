---
name: import-photos
tagline: The Python prototype that AIM grew out of.
summary: A command-line tool that copies photos off a card, reads the date in each photo's EXIF data and sorts them into a folder for each month. AIM replaced it.
kind: Python command-line tool
repo: https://github.com/thomassouthcott/import-photos
licence: GPL-3.0
stack: [Python, Pillow, pytest]
order: 3
cover: ./import-photos/cover.png
---

## What it does

You give import-photos a source folder, such as a memory card, and a destination, and it copies the photos from the one to the other. It reads the date in each photo's EXIF data, and sorts the copies into a folder for each month. It can keep to the photos of one date, and it can move the files instead of copying them.

I wrote it in 2024. It is the prototype for [AIM](/projects/aim), which does the same job by itself when a card is plugged in.

## How it's built

It is a Python package of about 540 lines, for Python 3.12 or later. Its parts are kept apart: one module reads the arguments, one holds the configuration, one checks what was typed, and one finds and copies the files. Pillow reads the EXIF data, and tabulate draws the table that sums up a run.

## How it's tested

pytest runs 70 tests, and the project measures their coverage. Just over half of them, 37, are on the module that finds, filters and copies the files. The rest cover the arguments, the configuration, the command-line helpers and the validators.
