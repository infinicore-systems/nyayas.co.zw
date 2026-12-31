# Nyayas — Learn Shona

**Learn Shona, one pattern at a time.** A free, open-source, adaptive learning platform for practical conversational Zimbabwean Shona, built as an Infinicore community project.

Nyayas was inspired by an adult learner with strong existing vocabulary who needed help with sentence structure, subject prefixes, tense, negation and natural conversation. It meets learners where they are instead of forcing everyone through the same sequence.

## What works in v0.5.0 (pilot)

- Eleven-question written starting-point assessment across nine skill areas, with three provisional placement bands and transparent scoring.
- Nine lesson-first modules with contrasting colour-coded examples, reference tables, question-specific hints and a review-lesson action.
- More than 600 controlled, original exercises covering present, future and past, with at least 12 sentences in every skill, including both translation directions and subject-identification drills.
- Adaptive learning prioritises foundational gaps, teaches before practice, and continues one skill until independent practice is strong; it alternates comprehension and production, isolates subject identification after mistakes, avoids recent items and proposes targeted explanations where supported.
- Missed questions that return after a few others, spaced review of strong skills, and a return to adaptive learning once a chosen skill is strong.
- Colour-coded morphological explanations and a regular-verb sentence builder.
- Personal encouragement, practice statistics, a learning history and explicit self-review when a valid translation is not in the answer bank.
- Download, import and resume a versioned JSON file, including a partially typed answer or submitted feedback.
- “Remember me on this device”, off by default: saves progress in the browser's localStorage, with a delete button. Nothing is stored unless the learner turns it on.
- Optional contact details in RAM only: user-initiated native file sharing where the browser supports it; manual download-and-attach fallback and recipient shortcuts.
- Small, responsive, dependency-free static site. No server-side application, database, authentication, advertising, telemetry, tracking pixels, cookies, IndexedDB, or service worker.

**Pilot limitations:** No automatic outbound email or WhatsApp sending; those would require access to third-party messaging systems, authentication, abuse mitigation and a revised privacy model. Browser file sharing depends on device support. The draft shortcuts cannot attach files automatically. There is no audio corpus or speech grading yet. Automated text grading is intentionally conservative, not an LLM, and may miss valid variants. "Strong practice" is an internal learning signal, not certified proficiency. This initial written curriculum needs native-speaker and educator review before a broad public launch. It is not a comprehensive Shona course or a substitute for conversation with native speakers.

## Run locally

Requires Node.js 20+ for tests and Python 3 for the static development server. No transpilation, and the site and `npm test` need no dependencies. The browser test needs Playwright.

```bash
npm test
npm start
# Open http://localhost:8080

# Browser test
(cd tests/browser && npm ci && npx playwright install chromium)
npm run test:browser
```

## Netlify

The authoritative source is `infinicore-systems/nyayas.co.zw`. The static output is `public/`. GitHub Actions runs the unit and browser tests on every pull request. The Netlify build command is `npm test`, so a failing unit test stops a deploy. There is no environment secret.

1. Create/select the dedicated Nyayas Netlify account/team, then import the public repository.
2. Set production branch to `main`; the build command `npm test` and publish directory `public` are already in `netlify.toml`.
3. Deploy to the generated Netlify preview URL and verify onboarding, assessment, export, import, sharing fallback and mobile layout.
4. Only after sign-off, add `nyayas.co.zw` as a custom domain. Inventory the existing site, DNS and mail records before detaching the domain from the former Netlify site. Follow the new site's exact DNS and TLS instructions; do not alter MX, SPF, DKIM or DMARC records. Keep the old site available as a rollback destination until the new endpoint and certificate work.
5. Add a www redirect only if required and verify renewal/ownership of the domain.

## Architecture

```
public/
  index.html        accessibility-aware static shell
  styles.css        responsive interface
  curriculum.mjs    sentence patterns + curated phrases (review status: docs/shona-review.json)
  lessons.mjs       worked examples and pattern-based exercise hints
  engine.mjs        deterministic adaptive selection, grading, import/export
  migrations.mjs    steps that carry saved files to a new curriculum version
  app.mjs           browser UI and native attachment sharing
  greeting.mjs      short, skippable welcome for new visitors
tests/              dependency-free unit tests, saved-file samples and a browser test
docs/               privacy, curriculum, schema and release notes
netlify.toml        publish and security header configuration
```

The site has one trust boundary: the learner's browser. The application never transmits a learner's name, answers or contacts to Nyayas. Static hosting itself may process routine request metadata. Progress exports are unencrypted and belong to the learner. Import validates size, schema, history and expected exercise position; this is not a signed or tamper-proof credential.

See [learning design](docs/LEARNING.md), [privacy and progress format](docs/PRIVACY.md), and [deployment checklist](docs/DEPLOYMENT.md).

## Contribute

We especially welcome native Shona speakers, language educators, accessibility testers and contributors with recordings made with explicit redistribution consent. Please distinguish dialect and register where relevant. Add validated alternate answers, contextual usage and tests rather than silently assuming only one translation is possible. No learner files, transcripts or contact details should be submitted to GitHub or issue trackers.

Code and original project content are licensed under MIT; third-party materials are not included. See LICENSE. Brand artwork is supplied by the project owner: Nyayas Heritage identity v1.0 and Infinicore neNyayas (Zimbabwean colour edition) v1.0. The artwork, marks and sponsor identity are not granted a trademark licence under the MIT software licence. Only the website-ready derivatives are deployed in public/assets; the complete source and marketing packs remain separate. The original Proudly Zimbabwean footer badge is a community-project identity, not an official government mark.
