---
name: Open Macro Builder
tagline: Turn a spare keypad into layers of macros, on Windows.
summary: Turns a spare keypad into layers of macros on Windows. You lay it out in a visual configurator, and AutoHotkey or the PowerShell already in Windows runs it.
kind: Windows app
repo: https://github.com/hotdog-Studio/Open-Macro-Builder
licence: GPL-3.0
action:
  label: Open the configurator
  href: https://omb.hotdog.studio
links:
  - label: Releases
    href: https://github.com/hotdog-Studio/Open-Macro-Builder/releases
  - label: Wiki
    href: https://github.com/hotdog-Studio/Open-Macro-Builder/wiki
stack:
  - AutoHotkey
  - PowerShell
  - 'C#'
  - TypeScript
  - React
  - Electron
  - Vitest
  - Playwright
  - Pester
  - SonarQube
  - Jenkins
badges:
  - label: latest release
    src: https://img.shields.io/github/v/release/hotdog-Studio/Open-Macro-Builder?sort=semver
    href: https://github.com/hotdog-Studio/Open-Macro-Builder/releases/latest
    width: 110
screenshots:
  - src: ./open-macro-builder/macros.png
    alt: 'The Macros tab of the configurator. The Chrome layer is open on the pad, whose twelve macro keys are labelled YouTube, Google, New Tab and so on, and the key F15 is selected. A list of commands is on the left. A panel on the right shows that the key runs ChromeNewTab, which exists in both AutoHotkey and PowerShell.'
    caption: The Macros tab, where commands are dragged onto the keys of a layer. Every drag can also be done from the keyboard.
  - src: ./open-macro-builder/layers.png
    alt: 'The Layers tab, headed "What each key selects while Fn is held". Nine keys of the pad carry the icon of the layer they select, such as Media, Programs, Chrome, VS Code and Windows, and three keys are empty. The Chrome layer is selected. A panel on the right holds its title and icon, above a preview of the overlay.'
    caption: Layers are given to keys here. Holding Fn and pressing a layer's key picks that layer.
  - src: ./open-macro-builder/pad-shape.png
    alt: 'The Pad shape tab, headed "The physical pad. One grid square is one key unit." A grid holds the keys F13 to F24 and a double-width Fn key. F22 is selected and is two squares tall. Options for the overlay are on the left. A panel on the right names the keyboard key that the selected key sends, above a preview of the overlay.'
    caption: The pad is drawn key by key to match the real keypad. The overlay, previewed on the right, takes the same shape.
  - src: ./open-macro-builder/commands.png
    alt: 'The Commands tab with the AutoHotkey file media.ahk open in a code editor, under a switch between AutoHotkey and PowerShell. A list on the left gives each command file with its count of commands in both languages. A list on the right shows that each of the five commands in this file exists in both.'
    caption: The command files can be read and edited in the app. A tick shows that a command exists in that language, and you can write your own in either.
  - src: ./open-macro-builder/overlay.png
    alt: 'The overlay on screen: key pictures laid out like a numpad on a dark background. Some carry the icon of a layer, among them Chrome, VS Code and Windows, and labels above most of them name macros such as Shutdown, Sleep, Screen Off and Close Win.'
    caption: The overlay that appears while Fn is held. This is the picture that the project's repository ships.
order: 3
---

## What it does

Open Macro Builder turns a spare keypad into layers of macros on Windows. You bind its keys to F13 to F24 and pick one key as Fn. Hold Fn to see an overlay of your layers, and tap a key to choose one. Let go, and each key runs the macro in its slot of that layer.

You draw the pad, arrange the layers and drop commands onto keys in a configurator that runs as a desktop app, or in Chrome or Edge. The macropad itself runs on AutoHotkey v2, or on the PowerShell already in Windows, from the same layout file.

## How it's built

I wrote the original AutoHotkey version by hand. Most of what came after was written with Claude Code, Anthropic's coding assistant, working under my direction: the configurator, the PowerShell version, the rework of the AutoHotkey version, the tests and the documentation. Nothing is merged on the assistant's word. Each change must pass the test suites, on Linux and on a Windows machine with a real desktop, and a SonarQube quality gate.

The configurator is one React app in TypeScript that runs in a browser tab or inside an Electron window. Every green build of the `develop` branch is a release.

## How it's tested

Every suite runs in the build of every branch, among them:

- The configurator's logic and state run in Vitest.
- Its interface runs in a headless browser, with real mouse drags, keyboard and touch. One suite compares pictures of the pad with references.
- The built desktop app is started and driven, through drag and save and the unsaved-changes prompt.
- The PowerShell version has Pester tests, which also check that both versions press the same keys and build the same layout.
- Integration tests use real keys, real windows and the real AutoHotkey interpreter.
- An end-to-end test starts each version of the macropad on a real desktop and presses the macro keys as a keyboard would. It checks what happened, such as a window that opened and is active, a window that moved, or the exact keys a stand-in window received.

Every command must have an end-to-end case or a stated reason for having none, and the build fails any command with neither.

On 24 December 2026 the source held 99 Vitest and 39 Pester test files.

Some limits: the AutoHotkey version has no unit tests of its own, and is covered by the end-to-end test and by Pester tests that read its scripts. SonarQube has no analyser for PowerShell or AutoHotkey, so those scripts get only its text and secrets checks. The PowerShell version's C# is not analysed. The end-to-end test leaves out the power commands, which lock or shut down the PC. Some other cases cannot run on the build machine, which for one thing has no second monitor.
