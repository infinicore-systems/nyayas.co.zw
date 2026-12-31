# Launch checklist

Last checked 22 December 2026, version 0.5.0. The site is live at https://nyayas.co.zw as a pilot. Merging to `main` publishes it.

**Done**

- [x] Original static application and curriculum
- [x] Unit and browser tests on every pull request, and unit tests before each deploy
- [x] Netlify project linked to the public GitHub repository, with the owner approving each merge
- [x] Custom domain with HTTPS and security headers
- [x] All Shona and grammar notes in version 0.4.0 confirmed by a native speaker (reported by the project owner)
- [x] Saved files from every earlier version still open
- [x] Link preview, sitemap and robots file

**Before a wider launch**

- [ ] Shona review of the additions in version 0.5.0, listed under `awaiting` in `docs/shona-review.json`
- [ ] The [phone test](#phone-test) on a real Android phone and a real iPhone
- [ ] A screen reader check, and desktop checks in Safari and Firefox
- [ ] `https://www.nyayas.co.zw` opens the site or redirects to it
- [ ] A test link in WhatsApp shows the preview image
- [ ] Owner sign-off

## Phone test

About ten minutes per phone. Use Chrome on Android and Safari on iPhone. Write down the phone model and anything that looks wrong.

1. Open https://nyayas.co.zw from a link sent in WhatsApp. The link should show a picture and a title.
2. The welcome should greet you with **Makadii?** Choose **Show me the meaning**, then **Let’s begin**. Enter a first name, turn on **Remember me on this device** and start.
3. Type an answer and press Enter or Done on the keyboard. The feedback should appear without scrolling to find it.
4. Skip the rest of the assessment and start the lesson. No text should be cut off, and nothing should scroll sideways.
5. Half type an answer, close the browser completely, reopen the site and choose **Continue learning**. The half-typed answer should be there.
6. Open **Save & exit**, download the file, then try **Share JSON attachment**.
7. Choose **Delete from this device**, then **End session**. The start page should no longer greet you by name.
8. Choose **Continue from a progress file** and open the file you downloaded.

## Manual acceptance scenarios

1. Enter first name, leave contact fields blank, attempt all diagnostic questions including skip.
2. Enter optional contact fields and confirm the exported file excludes both.
3. Export during a partially entered answer; end session; import; verify exact draft. Repeat after submitting feedback and after the diagnostic summary.
4. Try a malformed JSON file, unknown schema/curriculum version and >2 MB file. Confirm errors and no data transmitted.
5. Exercise a wrong subject, verb choice, and final vowel in an English-to-Shona wish prompt; verify targeted correction. Confirm valid unmatched alternate can be recorded separately.
6. Use subject/time/action sentence builder; return to the same exercise.
7. Download an attachment and optionally share from Android/iOS over HTTPS. Confirm unsupported file sharing displays the manual fallback.
8. Inspect browser network/storage: only same-origin static assets during learning, and nothing in storage while “Remember me on this device” is off. Explicit external draft shortcuts are exceptions.
9. Turn on “Remember me on this device”, half type an answer, close the browser and reopen it; continue; then delete the copy and confirm that storage is empty. Repeat in a private window.
10. Check at widths 360, 390 and 1440 px; keyboard-only navigation; high zoom; no clipped words on morphology tiles.

## Troubleshooting

**The first preview of a new pull request fails within seconds with `git ref pull/N/head does not exist`.** Netlify started before GitHub had finished creating the pull request. The code is not at fault. Retry the deploy in Netlify, or push the next commit.
