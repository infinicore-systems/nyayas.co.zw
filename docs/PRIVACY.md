# Privacy and portable progress

## Data flow

- First name and optional contact details are held in page memory. Contact details are never saved or exported.
- The browser receives public static assets. No learning data is posted to an API, form, server function or repository. No service worker is used, and nothing is written to browser storage unless the learner turns on “Remember me on this device” (below). The separate page for Shona reviewers keeps its answers on the reviewer's device; see [REVIEW.md](REVIEW.md).
- Hosting infrastructure can retain normal access metadata such as IP address and user agent. Do not advertise an absolute guarantee that infrastructure has no request logs.
- Email and phone are excluded from exported history. Native sharing hands an actual JSON file to a user-selected app, if supported. Email and WhatsApp draft shortcuts disclose the user-selected recipient to that app and require manual attachment. User confirms sending; app/provider may retain the message.
- End session clears application state after confirmation, but keeps a copy the learner chose to save on the device. Otherwise reload/close loses page memory, and the browser may warn of unsaved progress. No recovery service exists.

## Remember me on this device

- Off by default. The learner turns it on when starting, when opening a file, or under Save & exit.
- It keeps one progress file, in the format below, in `localStorage` under the key `nyayas-progress`. It holds the first name, answers and position, never the contact details. It is not encrypted, and it is never sent anywhere.
- It is updated on every screen change and when the tab is hidden, so a half-typed answer is kept.
- “Delete from this device” on the start page or under Save & exit removes it. Ending the session does not.
- A saved copy is only replaced by another learner's after a confirmation. If another tab changes or deletes the copy, this tab stops saving rather than overwriting it.
- Browsers may clear site data themselves, and may refuse to save. The page says so if saving fails, and still offers the file.
- Netlify's free plan adds its own badge script to the page. It is not part of this repository.

## Format v1

```json
{
  "format": "nyayas-progress",
  "schemaVersion": 1,
  "curriculumVersion": "2026.12.2",
  "learner": {"firstName": "Example"},
  "seed": "example",
  "startedAt": "2026-12-22T00:00:00.000Z",
  "phase": "diagnostic",
  "diagnosticIndex": 0,
  "attempts": [],
  "currentId": "what-do-r",
  "draft": "",
  "answered": false,
  "focus": null,
  "lessonPending": false,
  "hintUsed": false,
  "exportedAt": "2026-12-22T00:00:00.000Z"
}
```

Attempt records hold stable exercise ID, mode, learner answer, verdict and timestamp, with optional `assisted: true` for guided practice. While a learner-chosen skill is in `focus`, an optional `focusFrom` holds the number of attempts recorded when it was chosen. The additive lesson and hint fields are optional on legacy v1 exports. Those files continue to import; in-progress drafts and feedback remain intact, and a fresh practice question opens its lesson first. Older practice attempts did not track hints. Prompt/expected answer/explanation are reconstructed from the versioned curriculum. The file is portable and readable; it is not encrypted, authenticated, or a credential. Do not trust it as proof of fluency.

Importer caps bytes/records/field lengths, checks the schema version, canonical known question IDs and diagnostic sequence, keeps the recorded verdicts, validates current question state, and discards unknown keys. No executable content. Rendering escapes untrusted values. Unsupported versions fail clearly and do not overwrite a current session.

### Changing content without breaking saved files

- Adding or correcting an accepted answer needs no version change. Past results stay as recorded.
- Adding exercises needs a new `CURRICULUM` version and a step that returns the file unchanged, so an older page says it does not recognise the file.
- Removing or renaming an exercise, or changing the assessment, needs a new `CURRICULUM` version and a step in `public/migrations.mjs`.
- With each release, add sample files to `tests/fixtures/`. Never edit samples from an earlier release.
