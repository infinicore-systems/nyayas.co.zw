# Release 0.1.0 checklist

- [x] Original static application and curriculum
- [x] Automated engine tests
- [x] Netlify static publish configuration and security headers
- [ ] Native-speaker/educator validation of pilot curriculum
- [ ] Browser acceptance: desktop, Android and iOS; keyboard navigation; download and re-import; sharing support; accessibility; actual HTTPS security headers
- [ ] New Netlify account/team selected and project linked to public GitHub repository
- [ ] Deploy preview and owner approval
- [ ] Confirm current DNS and existing Netlify assignment; preserve email records; prepare rollback
- [ ] Assign custom domain to new site and confirm TLS

Do not move the production domain during prototype/preview work. Netlify's generated preview URL is the test destination until acceptance.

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
