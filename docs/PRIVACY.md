# Privacy and portable progress

## Data flow

- First name and optional contact details are held in page memory only.
- The browser receives public static assets. No learning data is posted to an API, form, server function or repository. No service worker or browser persistence is used.
- Hosting infrastructure can retain normal access metadata such as IP address and user agent. Do not advertise an absolute guarantee that infrastructure has no request logs.
- Email and phone are excluded from exported history. Native sharing hands an actual JSON file to a user-selected app, if supported. Email and WhatsApp draft shortcuts disclose the user-selected recipient to that app and require manual attachment. User confirms sending; app/provider may retain the message.
- End session clears application state after confirmation. Reload/close loses page memory, and the browser may warn of unsaved progress. No recovery service exists.

## Format v1

```json
{
  "format": "nyayas-progress",
  "schemaVersion": 1,
  "curriculumVersion": "2026.12.1",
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

Attempt records hold stable exercise ID, mode, learner answer, verdict and timestamp, with optional `assisted: true` for guided practice. The additive lesson and hint fields are optional on legacy v1 exports. Those files continue to import; in-progress drafts and feedback remain intact, and a fresh practice question opens its lesson first. Older practice attempts did not track hints. Prompt/expected answer/explanation are reconstructed from the versioned curriculum. The file is portable and readable; it is not encrypted, authenticated, or a credential. Do not trust it as proof of fluency.

Importer caps bytes/records/field lengths, checks exact versions, canonical known question IDs and diagnostic sequence, recomputes automated verdicts, validates current question state, and discards unknown keys. No executable content. Rendering escapes untrusted values. Unsupported versions fail clearly and do not overwrite a current session. Future upgrades require explicit version migrations and retained old exercise definitions.

## Welcome preview

The separate welcome preview offers opt-in Cloudflare Turnstile verification. The widget loads from Cloudflare after a visitor chooses Verify; it can process browser and network signals and the token is sent to the Nyayas verification function for server-side validation by Cloudflare. See https://www.cloudflare.com/privacypolicy/. Learning remains directly accessible without it. The optional private MP3 selector creates a local browser object URL and Nyayas does not upload, retain, or log the audio. No learner progress is sent to the verification endpoint.
