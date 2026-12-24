# CliScrollMenu screenshots

Taken on 24 December 2026 from release 2.1.0 (commit 8c3d2dd), running the repository's demo script, `Scripts/Example.ps1`, as it is.

- Terminal: Windows Terminal 1.25.3131.0, running Windows PowerShell 5.1 with `-NoProfile`
- Window: 100 columns by 30 rows. On the machine they were taken on that came to 935 by 628 pixels a picture; the terminal's font and the display's scaling decide it.
- Tab title: `CliScrollMenu`, set with `$Host.UI.RawUI.WindowTitle` before the demo starts
- Current folder: a scratch folder outside the clone, because the demo writes a log file, `cliScrollMenu.log`, into the current folder. None of the four pictures shows what is in that folder.
- Capture: the window alone, with the Win32 `PrintWindow` call and its `PW_RENDERFULLCONTENT` flag (2), from a process that had called `SetProcessDPIAware`. Each picture is cropped to the frame that `DwmGetWindowAttribute` gives as `DWMWA_EXTENDED_FRAME_BOUNDS`, which leaves out the window's invisible border, and saved as a PNG.
- Keys: written into the demo's console input by a second process, so the window never needed the focus. Pressing them by hand gives the same pictures. The scripts that sent the keys and took the pictures are not in this repository; this note says what they did.

## To retake them

1. Clone the repository. Open Windows Terminal in a scratch folder, sized to 100 columns by 30 rows. The demo writes its log file there.
2. Set the tab's title: `$Host.UI.RawUI.WindowTitle = 'CliScrollMenu'`.
3. Run `Scripts\Example.ps1` from the clone, by its full path. It loads the module from the clone, so nothing needs installing.
4. `main-menu.png`: the main menu as it opens.
5. `sub-menu.png`: choose item 1, "Go to Sub Menu".
6. `multi-select.png`: from the main menu choose item 6, "Multi-Select List Menu". Press Space on Option 1, then Down, then Space on Option 2.
7. `command.png`: from the main menu choose item 8, "Answer a question", and take the picture while it waits for the answer.

Do not use item 2, "Select Item", for a public picture. It lists the files of the user's own folder, and the full path of a picked file goes in the footer.

Save each picture as a PNG with no metadata: no text chunk, EXIF, timestamp or colour profile. A unit test fails on a screenshot that carries any.
