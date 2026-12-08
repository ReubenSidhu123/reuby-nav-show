# The R&N Show — Together edition
Installable two-player game show hosted on GitHub Pages.

## Play
Open the website, import your privately supplied version-1 JSON pack in Backstage, then use Games for local play or Online for two-device play. The optional illustrated pack contains the same game data with an optional art field. Both versions interoperate online when their names and question content match. Scores and artwork for local games remain on-device.

## Live multiplayer
Email/password sign-in connects to the configured Firebase Realtime Database. Only accounts allowed by the project's database rules can enter the live room. Each player claims their own seat once; send or accept an invitation to play the same round simultaneously. Memory Lane, Mind Reader, Telepathy, Midnight Escape and Main Event are supported. Shared round state, choices and scores are persisted at show/online-v1. A SHA-256 fingerprint confirms matching question banks; raw questions and artwork are not sent to Firebase. Online mode requires an internet connection, and invitations are visible inside the app rather than delivered as push notifications.

The two accounts are trusted participants: rules restrict access to those accounts, but client scoring and answer concealment are not a server-enforced anti-cheat system. Both authorised participants can inspect or modify shared data with developer tools. Keep the database rules restricted; do not grant public access. Do not publish credentials, raw chats, private artwork or question packs. The Firebase web configuration is public client configuration, not an administrator key.

## Install
Use Chrome's Install app/Add to home screen or Safari's Add to Home Screen. Existing installations should update on an online reload. Do not clear site data unless you have backed up the private pack and any local scores.

## Testing
Live state transitions are client-side and use Firebase transactions. Actual two-device testing requires both authorised users to sign in. No server or paid cloud function is required for this trusted two-person edition.
