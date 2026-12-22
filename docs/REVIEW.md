# Shona review page

`/review/` lets a Shona speaker check new wording on a phone, without an account or a spreadsheet. They read one group at a time, mark only what is wrong, and approve the rest with one button. At the end they send a short message, by WhatsApp or any other app, to whoever gave them the link.

The page is not linked from the lessons and asks search engines not to list it, but anyone with the address can open it.

## Starting a new round

1. Add a file such as `public/review/round-4.mjs`, shaped like the others, with a new `id` and `title`. List it in `public/review/rounds.mjs`. The page shows every round listed there, in order. Remove a round once its answers are in.
2. Each group has an `id` (lower-case letters and hyphens, not used by another listed round), a `title` and `items`. Keep groups to about 15 items.
3. A phrase has `shona`, `english`, `note` (what learners are told) and, if needed, `also` (other accepted answers). A grammar note has `topic` and `note`.
4. Run `npm test`.

If wording changes during a round, saved answers for that group are dropped and it must be checked again. Other groups keep their answers.

## Reading the answers

- Each round has its own section and its own `Ref`.
- Everything in a finished group that is not listed under “Needs a change” or “Not sure” was marked right.
- “Past tense 3” means the third item in that group.
- `Ref` identifies the exact wording the reviewer saw. If it differs from the current round, the wording has changed since.

## Privacy

Answers, and the optional name and dialect, are kept in this browser's `localStorage` under `nyayas-review` so that a reviewer can stop and return. “Clear my answers” empties them. The page sends nothing itself. The message goes only where the reviewer sends it.
