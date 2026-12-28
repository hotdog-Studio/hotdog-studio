---
name: Keybrook
tagline: The hitbox for keyboard warriors.
summary: A hitbox controller in the shape of a 60% keyboard. A circuit board for a Brook fighting board, with a printed faceplate, that fits a keyboard case.
kind: Hardware project
repo: https://github.com/thomassouthcott/Keybrook
stack: [PCB design, 3D printing]
screenshots:
  - src: ./keybrook/built.png
    alt: 'A finished Keybrook in a black keyboard case, on a desk mat. Eighteen backlit keys sit in four groups on a carbon-fibre patterned faceplate: F1 to F3 and W, A, S, D on the left, and F4 to F6 above two rows of four keys on the right. A braided cable leaves the top left corner.'
    caption: A Keybrook built from the files in the repository.
  - src: ./keybrook/board.png
    alt: 'A render of both sides of the Keybrook circuit board, revision 1.0. The front has footprints for eighteen key switches and a USB-C socket. The back has a square of pin holes labelled "Brook PS3/PS4", where the fighting board is fitted.'
    caption: Both sides of the circuit board. The square on the back is where the Brook board goes.
order: 3
---

## What it does

Keybrook is a hitbox: a controller for fighting games that has buttons where an arcade stick has a lever. This one is the size and shape of a 60% keyboard. It takes 18 ordinary keyboard switches as its buttons, each with a light under it, and it plugs in by USB-C.

## How it's built

It is a circuit board that carries a Brook fighting board, either the P3/P4 Mini or the P5 Mini. The Brook board is the part that a console sees as a controller. Keybrook's own board fits a keyboard case made to the GH60 pattern, and a faceplate printed in resin covers it.

The repository has what a board maker needs (the Gerber files, the bill of materials and the placement file), the model of the faceplate, a parts list and a ten-step assembly guide. It credits two earlier designs, Voyager60 and Flatbox.

## How it's tested

It has no automated tests, because it is a circuit board. The one in the picture was built from these files.
