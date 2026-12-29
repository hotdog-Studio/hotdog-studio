# Reel Raffle screenshots

Taken on 24 December 2026 from the live site, <https://reelraffle.org>, whose footer showed version 1.3.16.

Nobody was signed in. These are the site's public pages, not the app behind the login.

- Tool: Playwright driving Google Chrome, headless
- Window: 1280 by 800 at a device scale of 2, which makes each picture 2560 by 1600 pixels
- Settings: dark colour scheme, `en-GB`, reduced motion
- Each picture is the part of the page the window shows, not the whole page. Each page was left until the network was idle and its fonts had loaded.

## To retake them

Open each address at that window size and save the picture under its name:

- `home.png`: <https://reelraffle.org/>
- `how-it-works.png`: <https://reelraffle.org/how-it-works>
- `features.png`: <https://reelraffle.org/features>

Save each picture as a PNG with no metadata: no text chunk, EXIF, timestamp or colour profile. A unit test fails on a screenshot that carries any.

## Not shown

The app itself (a club, the hat, a draw, a review) needs an account, so none of it is pictured.
