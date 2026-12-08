# The R&N Show

An installable, mobile-first, two-player game show. Public source contains the game engine only; no private question bank or original messages are committed.

## Setup
Enable GitHub Pages from Settings → Pages → Deploy from a branch → main → /(root). Open the published HTTPS URL in Chrome or Safari and import your private JSON question pack. Install from the browser menu or Share → Add to Home Screen. For offline use, open the hosted app online once so the service worker can cache it. Browser and operating-system storage policies can remove local data; keep a private backup of your JSON pack.

## Privacy
No server, tracking, API keys, sign-in or third-party network services. The pack is read on-device and stored in localStorage, not sent to GitHub. Data is not encrypted in device storage; anyone with access to that browser profile may access it. Only import content both players consent to using. Never commit a private pack to this repository. Imported answers, scores and history are local per browser/device. There is no live multiplayer across separate devices.

## Modes
Main Event, Memory Lane, Mind Reader, Telepathy, Midnight Escape and Solo Spotlight. Hall of Fame tracks local achievements and scores. Backstage allows replacing/removing a pack and exporting/resetting scores.

## Pack format
JSON object with version: 1, names: array of two names, trivia: arrays of [question, options, correctIndex, explanation], prompts: arrays of [question, choice1, choice2, choice3, choice4], puzzles: objects with q, a, b, answer, hint. At least 8 trivia, 8 prompts and 3 puzzles.

## Run locally
Serve these files from localhost or a secure HTTPS host. The service worker requires a secure origin. No build step.
