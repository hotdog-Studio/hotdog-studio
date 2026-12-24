# CliScrollMenu screenshots

Taken on 24 December 2026 from release 2.1.0 (commit 8c3d2dd), running the repository's demo script, `Scripts/Example.ps1`, as it is.

- Terminal: Windows Terminal 1.25.3131.0, running Windows PowerShell 5.1 with `-NoProfile`
- Window: 100 columns by 30 rows, which makes each picture 935 by 628 pixels
- Capture: the window alone, with the Win32 `PrintWindow` call, saved as a PNG

## To retake them

1. Clone the repository and open Windows Terminal at its root, sized to 100 columns by 30 rows.
2. Run `.\Scripts\Example.ps1`. It loads the module from the clone, so nothing needs installing.
3. `main-menu.png`: the main menu as it opens.
4. `sub-menu.png`: choose item 1, "Go to Sub Menu".
5. `multi-select.png`: from the main menu choose item 6, "Multi-Select List Menu". Press Space on Option 1, then Down, then Space on Option 2.
6. `command.png`: from the main menu choose item 8, "Answer a question", and take the picture while it waits for the answer.

Do not use item 2, "Select Item", for a public picture. It lists the files of the user's own folder, and the full path of a picked file goes in the footer.

Save each picture as a PNG with no metadata: no text chunk, EXIF, timestamp or colour profile. A unit test fails on a screenshot that carries any.
