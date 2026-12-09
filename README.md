# The R&N Show — Together edition
Installable two-player game show hosted on GitHub Pages.

## Play
Open the website, import your privately supplied version-1 JSON pack in Backstage, then use Games for local play or Online for two-device play. The optional illustrated pack contains the same game data with an optional art field. Both versions interoperate online when their names and question content match. Scores and artwork for local games remain on-device.

## Live multiplayer
Email/password sign-in connects to the configured Firebase Realtime Database. Only accounts allowed by the project's database rules can enter the live room. Each player claims their own seat once; send or accept an invitation to play the same round simultaneously. Memory Lane, Mind Reader, Telepathy, Midnight Escape and Main Event are supported. Shared round state, choices and scores are persisted at show/online-v1. A SHA-256 fingerprint confirms matching question banks; raw questions and artwork are not sent to Firebase. Online mode requires an internet connection, and invitations are visible inside the app rather than delivered as push notifications.

The two accounts are trusted participants: rules restrict access to those accounts, but client scoring and answer concealment are not a server-enforced anti-cheat system. Both authorised participants can inspect or modify shared data with developer tools. Keep the database rules restricted; do not grant public access. Do not publish credentials, raw chats, private artwork or question packs. The Firebase web configuration is public client configuration, not an administrator key.

## Gentle competitive timing (v3.1)
Memory Lane and Main Event trivia have 25 seconds per answer, awarding 100 for a correct answer plus a linearly declining speed bonus of up to 50. Wrong or missed answers score zero. Mind Reader and Telepathy allow 45 seconds per answer (100 for a successful prediction or match, no speed bonus). Online rounds use a shared approximate Firebase clock and a short ready countdown; when both answers arrive or the deadline plus a one-second sync grace expires, the result is revealed. The grace is not extra answering time. Both players acknowledge the reveal before the next question starts. Shared-phone timers begin only after each player presses ready. Solo Spotlight retains its score out of five, with a 25-second timer. Midnight Escape retains its five-minute shared clock. Older recorded scores are preserved and normalised for lifetime point totals; new matches use the new scale. Both phones should reload to v3.1 before starting a new live match. Timing and scoring are client-side, so network latency and clock-offset estimation can affect close races.

## Install
Use Chrome's Install app/Add to home screen or Safari's Add to Home Screen. Existing installations should update on an online reload. Do not clear site data unless you have backed up the private pack and any local scores.

## Testing
Live state transitions are client-side and use Firebase transactions. Actual two-device testing requires both authorised users to sign in. No server or paid cloud function is required for this trusted two-person edition.
