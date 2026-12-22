# Welcome soundtrack — staged prototype

The existing learning app remains at `/`. The independent welcome prototype is at `/welcome/`. The animation, optional soundtrack player, volume control, artist credit container, distinct Ready and Proceed actions, five-second exit fade and immediate silent path are implemented without changing the existing app.

The checkbox is an interaction demonstrator only, not anti-bot verification. Managed verification is a separate release task; do not present this as a security boundary.

## Local-only rights review

The public repository contains no third-party recording, logo, private correspondence or rights approval. The default config is disabled. The browser also refuses to enable audio on non-loopback hosts even if a config is accidentally enabled. Do not deploy the privately prepared directory.

1. Obtain the reference audio and logo privately from the project owner. Do not commit either to Git.
2. From the repository root: `node scripts/prepare-welcome-preview.mjs /path/to/recording.mp3 /path/to/logo.webp "Artist" "Song"`.
3. Follow the printed command to serve the disposable output bound only to 127.0.0.1; open the printed /welcome/ URL.
4. Verify logo, title, artist identity, user-initiated audio playback, pause/resume, volume, reduced motion, Ready then Proceed, five-second fade, and skip without sound. Test desktop and real mobile devices; mobile native audio-volume behavior may differ. Repeat playback and automatic playback are deliberately off in the private preview.
5. Stop the server and delete the disposable directory when finished. Do not use public preview URLs to share unapproved assets.

## Release gate (not satisfied by the prototype)

- Record written rights-holder clearances, approved edition/file hash and credit, approval of playback (full recording or excerpt, loop if allowed), and any necessary collecting-society permissions. Confirm approved band name, logo, and exact social/music links separately; public co-brand campaigns require distinct approval. Keep evidence outside Git.
- Implement a separate authorised production asset supply, with restricted storage/build upload, exact approved manifest, origin allowlist, release enable flag, cache/takedown controls, expiry and hard-disable procedure. Never put music or the artist logo in the MIT repo. Do not mistake hiding a player for withdrawing a publicly hosted file.
- Install and test managed human verification if retained, including updated privacy disclosure and scoped CSP. The public learning app is not an authentication boundary.
- Review the final UX and credits with the artist. Test mobile browser autoplay, accessibility, Web Audio gain fade, silent navigation, verification failures, direct learning links and a quick rollback. Run the existing test suite and deploy a rights-safe preview.
- Only after acceptance: move learning to a confirmed route or retain it at the current route with a deliberate redirect design. Rebase on the current main before integration. Rollback removes the entrance change while keeping learning available.
