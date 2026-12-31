---
name: CliScrollMenu
tagline: Scrolling, nested menus for PowerShell scripts.
summary: A PowerShell module that draws scrolling menus in the console, with sub-menus, multi-select lists and commands that run inside the menu.
kind: PowerShell module
repo: https://github.com/hotdog-Studio/cliScrollMenu
licence: MIT
action:
  label: View on the PowerShell Gallery
  href: https://www.powershellgallery.com/packages/CliScrollMenu
links:
  - label: Wiki
    href: https://github.com/hotdog-Studio/cliScrollMenu/wiki
stack: [PowerShell, 'C#', Pester, Jenkins]
badges:
  - label: PowerShell Gallery
    src: https://img.shields.io/powershellgallery/v/CliScrollMenu
    href: https://www.powershellgallery.com/packages/CliScrollMenu
    width: 160
screenshots:
  - src: ./cli-scroll-menu/main-menu.png
    alt: 'The main menu of the demo in Windows Terminal: a yellow frame of # characters, the headings "kinda bad file browser" and "K.B.F.B", twelve numbered items with the first highlighted in green, and a footer box reading "Selected: No item selected".'
    caption: The demo script from the repository, running in Windows Terminal.
  - src: ./cli-scroll-menu/sub-menu.png
    alt: 'The sub-menu of the demo, with five items: Send Remote Command, which is highlighted, Go down another level to Sub Sub Menu, Go Back, Go to Main Menu and Exit.'
    caption: A sub-menu. Go Back, Go to Main Menu and Exit are items the module provides.
  - src: ./cli-scroll-menu/multi-select.png
    alt: 'A list headed "Multi-Select Demo" with a tick box beside each option: Option 1 and Option 2 are ticked, Option 2 is highlighted, Option 3 is not ticked, and a Cancel entry follows.'
    caption: A multi-select list. Space ticks an entry and Enter returns the ticked ones.
  - src: ./cli-scroll-menu/command.png
    alt: 'A command running inside the frame of the menu, headed "A command that asks something". It has printed "What is your name:" and is waiting, and a line under the frame says that Ctrl+C twice stops it.'
    caption: A command running inside the frame. It has a keyboard there, so it can ask a question and wait for the answer.
order: 4
---

## What it does

CliScrollMenu is a PowerShell module for menus in the console. You describe a menu and its items in a script. The module draws it, handles the keys and runs the item the user picks.

A menu scrolls when it has more items than fit in the window, and an item can open another menu. There are multi-select lists too, and a command can run inside the frame with a screen and a keyboard, so it can ask a question.

```powershell
Install-Module -Name CliScrollMenu
```

It needs Windows PowerShell 5.1 or PowerShell 7.

## How it's built

It is a fork of [torgro/cliMenu](https://github.com/torgro/cliMenu), with thanks to the people who made it. I rewrote the drawing so that the screen is built as one string and written in one go, which made it about six times faster and lets a test read a frame as text.

Two C# files run a command inside the menu on a Windows pseudo console. They are compiled the first time a command is run, so the package holds no binaries.

Jenkins builds every branch, and a green build of `main` is released to the PowerShell Gallery.

## How it's tested

The suite is written in Pester: 447 tests in nine files, as the pipeline ran them for version 2.1.1 on 30 December 2026.

Only a few private functions touch the console, such as the ones that read a key, write a frame and ask for the window size. The tests replace those with fakes. Keys come from a list the test wrote, and every frame ends up in a variable where the test reads it as text. So the tests need no console, and run on a build server.

The tests of the pseudo console are the exception. A pseudo console needs no window, so these start real commands and type to them: a `Read-Host` that gets answered, an arrow key, Ctrl+C, a forced stop that takes the started programs with it, a resize, 100,000 lines of output, and one of the module's own menus run inside the frame and driven with keys.

Some tests guard one thing each:

- A speed test on a menu of 4,000 items has a limit of three seconds.
- The code must stay plain ASCII, because Windows PowerShell 5.1 reads a file with no byte-order mark as ANSI.
- The script that makes the GitHub release runs against a fake GitHub, and one test checks that it does not print the token.

A failed test stops the build.

The tests never open a menu on a screen, so they do not cover how one looks there. Nor do they cover Windows 10: both of my machines run Windows 11. The build server runs them on Windows PowerShell 5.1 only, although the module also supports PowerShell 7. The build has no linter and measures no coverage.
