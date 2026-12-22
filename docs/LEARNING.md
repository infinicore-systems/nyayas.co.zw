# Learning design and roadmap

## Model
The experience starts with eleven written diagnostic questions across nine skill areas: person/subject markers, tense, questions, negatives, clauses, requests, object prefixes, noun-class agreement and functional social speech. Each automatically confirmed answer is one point. Partial, skipped, unmatched and self-reviewed answers provide learning context but do not add points. The initial placement bands are Foundation (0–3), Pattern builder (4–7) and Extending understanding (8–11); they are transparent pilot heuristics, not validated language proficiency or a listening/speaking assessment.

Each skill has a lesson with contrasting examples, a takeaway, and a reference chart where helpful. Lessons appear before practice begins and when adaptive learning changes skill; learners can review the lesson and choose skills from Progress. Adaptive selection prioritises foundational gaps and stays with a skill until independent practice is strong (see [Practice order](#practice-order)). The lesson can be reviewed mid-exercise without discarding the draft.

A strong-practice marker requires four distinct independently confirmed correct practice answers, both comprehension (or person identification) and production, and at least 80% independently confirmed correct of up to the last five practice attempts. Hint-assisted correct answers are valid guided learning but do not count as independent evidence; diagnostic and self-reviewed answers do not count towards practice mastery. The UI explains these measures; there is no pass/fail grade. Legacy files remain compatible; old hint usage was not recorded, so earlier correct practice attempts retain their existing treatment.

## Pedagogical loop
1. Identify the learner's current understanding.
2. Present one concept using a familiar word.
3. Test comprehension of a phrase.
4. Reveal the components with consistent colours and specific explanations.
5. Reverse direction to produce a Shona sentence.
6. When subject selection, ending or verb selection is confused in a supported pattern, explain the error and isolate that skill.
7. Mix fresh vocabulary into a known pattern, then return to the weak skill.
8. Offer a sentence builder, progress review and continuation export.

## How written answers are graded
| Result | When |
| --- | --- |
| Correct | Matches an accepted answer, after ignoring case, punctuation and common English contractions. |
| Partial | Part of the pattern is right, or the spelling is within a letter or two. The note names the person, time, verb or ending to change. |
| Review | Shares a meaningful word with an accepted answer, so it may be another valid wording. |
| Try again | Nothing recognisable matches. |

Except when identifying the person, a learner can record an unmatched wording as valid. That is stored as a self-review and never counts as confirmed.

Extra accepted Shona answers are listed in `shonaAlternates` in `public/curriculum.mjs`. For regular sentences, mu- is accepted wherever English says "you".

## Shona review
`docs/shona-review.json` records which phrases, sentence patterns, accepted answers and lesson text a native speaker has checked, and which are still waiting. A test fails if a phrase or accepted answer is in neither list, so add new Shona under `awaiting` and move it to a dated review once it is checked.

## Practice order
Gaps are counted in other practice questions, not days, and are worked out from the recorded answers. The constants are at the top of the practice-order section in `public/engine.mjs`. They are pilot values, not validated ones.

| Situation | What happens |
| --- | --- |
| A question is missed, or answered with a hint | It returns after about 3 other questions. Each further miss doubles the gap, up to 24. |
| It is then answered independently | It returns after about 10 questions, then 30, and is then settled. |
| Five questions in a skill are still returning, with a recent mistake | New questions in that skill pause while those are practised. |
| A new skill is being learned | A question missed in an already strong skill may return after two answers in the new one. After four, one question from a rested strong skill may appear. Neither repeats a lesson. |
| 20 answers in one turn without becoming strong | Practice moves to another skill and comes back later, starting with the lesson. |
| The learner chose the skill | Practice stays there until it is strong and has had at least four answers, then returns to adaptive learning. |
| Every skill is strong | Questions rotate through all skills without lessons. A skill that slips below strong is practised until it recovers. |

Unless new questions are paused, questions due to return are not placed directly after one another. A self-reviewed answer settles a question. Lessons are shown when a skill begins or is picked up again, and stay available from every exercise.

## Boundaries
The initial generated curriculum intentionally uses regular stems for combinatorial forms. Fixed entries cover a handful of irregular/complex forms. Shona has dialect, accent, register, tense/aspect and spelling variation; no simple engine should treat every unmatched answer as incorrect. Curated variants and manual self-review prevent overclaiming. Native-speaker review and test expansion are required.

A useful grammatical reference is the public-domain FSI Shona Basic Course, especially units 5, 6, 8 and 12 (https://www.fsi-language-courses.org/fsi-shona-basic-course/). Project examples and explanations are independently written. No third-party recording or text corpus is bundled.

## Next milestones
- Have a native speaker check everything listed under `awaiting` in `docs/shona-review.json`, and an educator review the whole course.
- Add local audio assets for listening comprehension, at natural and slower speeds, with transcript revealed only after the response. Record with consenting contributors; capture dialect, register, attribution, redistribution licence, duration and phrase ID. Avoid synthetic voices that do not support Shona accurately. Use local static audio files, no external player or speech recognition uploads.
- Add interactive social dialogues, longer clauses and practical scenarios: greetings, arranging visits, helping at home, work, shops, transport, family conversations.
- Add richer contrastive morphology drills for recent vs distant past, noun-class concords, politeness, negation across tenses and verb extensions. Avoid unrestricted concatenation.
- Check the practice-order gaps with volunteers, and consider day-based review across sessions.
- Evaluate the written placement and practice metrics with consenting adult volunteers. No telemetry; collect only volunteered, anonymised findings.
- Consider optional public-domain or explicitly licensed dictionary/audio content after reviewing provenance and redistribution terms.
