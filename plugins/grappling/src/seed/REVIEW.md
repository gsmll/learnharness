# Seed review (2026-12-06)

Scope: `src/seed/**` and `tests/seed.test.ts`. Every entry is still `source: "seed"`: this is a desk review by an AI against published sources, **not** a coach's sign-off.

## Legality (what was verified)

Full citations and the exact encoding are in the comment block at the top of `subs.ts`. Summary:

| Column | Ruleset used | Primary source |
| --- | --- | --- |
| `ibjjf-white` | IBJJF adult/master white belt, gi and no-gi (identical column) | Rules Book v6.1, June 2024, art. 6.2.3 M table: https://www.ligabjj.com/ibjjfrules/2024JUN_IBJJF_Rules_EN.pdf (linked from https://ibjjf.com/books-videos/); column marks cross-checked on https://jiujitsu-news.com/a-complete-guide-to-ibjjf-legal-and-illegal-submissions/ and https://kingskungfu.com/bjj/legal-techniques/ibjjf/ |
| `ibjjf-white` (2027) | Rules Update effective 2027-01-01 | https://ibjjf.com/rule-changes-2027 , https://ibjjf.com/news/official-ibjjf-rules-update |
| `adcc` | ADCC professional (Worlds/Trials) rules, 2026 | https://cdn.shopify.com/s/files/1/0679/7950/9959/files/ADCC_Rules_2026_10-19.pdf ; Opens grid https://cdn.shopify.com/s/files/1/0679/7950/9959/files/2026_Grid_ADCC_Legal_Techs_720_26.pdf |
| `sub-only` | EBI-rules open-invite, adult white-belt/beginner | https://smoothcomp.com/en/event/30335/page/93334/rules ; https://submissionchallenge.com/pages/rules |

Every `?` is gone (`lg()` throws on it). Results:

- **IBJJF white illegal**: kneebar, toe hold, inside/outside heel hook, estima, calf slicer, bicep slicer, knee slicer (inferred), wrist lock, can opener, twister, crucifix and chin-strap cranks, slams, saddle/inside sankaku (reaping). **Legal**: banana split, omoplata, triangle, Ezekiel, guillotine, arm triangle family, waki-gatame (not named in the table), all common chokes and armbars.
- **Straight ankle lock**: legal for adult white under v6.1 but **illegal for white belts from 2027-01-01** (3.5 weeks after the verification date). Encoded illegal for `ibjjf-white`, with a note giving both dates. Flip it if the learner will compete before 2027.
- **ADCC**: any leg lock, wrist lock, can opener and twister legal; crucifix and chin-strap cranks encoded illegal (neck-crank rule is about trapping both shoulders; conservative); slams legal only while locked in a submission at Adult Trials/Worlds (`t.triangle-stack-slam` = legal, `t.closed-slam` = illegal, bodylock suplex legal). ADCC Opens adult beginner/intermediate differ only in banning slams.
- **Sub-only (EBI beginner reading)**: heel hooks, toe holds, estima, calf/bicep/knee slicers, kneebars, twisters, can openers, neck cranks and slams illegal; straight ankle, wrist lock, banana split and reaping legal. That page contradicts itself on kneebars (legal list vs "No Knee Bars"); the prohibition wins. Pro EBI and many promoters allow more (heel hooks for blue belt and up), so this is the safe beginner reading, not "anything goes".
- Positions can now carry `legality` (`pos()` takes `legal`, `note`); `saddle.bottom` is `XLL`, and the dilemma/technique edges into it inherit that.
- Not modelled (no node): jumping guard (foul for white belts; severe foul from 2027), kani basami (illegal in IBJJF and ADCC Opens), kidney compression from closed guard (illegal for white), single leg with head outside (prohibited but unpenalised for white belts; noted on `stand.single-leg`).

## Technique accuracy

Sources used: Kodokan technique descriptions on https://judo.ijf.org/techniques/ (ko-uchi-gari, o-soto-gari, uchi-mata, harai-goshi, sumi-gaeshi, tani-otoshi, kata-guruma, de-ashi-harai, okuri-ashi-harai), judoinfo.com and judo-ch.jp glossary for tani-otoshi / waki-gatame, https://judo.ijf.org kuzushi corners, Wikipedia (Anaconda/D'Arce threading), BJJ World / Jitsai / Digitsu write-ups for calf and bicep slicer mechanics (https://bjj-world.com/calf-slicer/, https://bjj-world.com/bjj-biceps-slicer-submission/).

Changed:
- **Judo throws** now state kuzushi direction per Kodokan: ko-uchi-gari and o-soto-gari to the rear/right-rear corner (weight on the reaped heel), uchi-mata and harai-goshi to the front/right-front corner, sumi-gaeshi front corner with the instep under the thigh, tani-otoshi rear corner with the foot behind both feet and a fall to the side. Tani-otoshi now says it ends in a scramble (side sacrifice), not an automatic top.
- **Added**: kata-guruma, de-ashi-harai, okuri-ashi-harai, collar arm drag to the back, kata-gatame (head-and-arm choke) from kesa and kuzure kesa, short choke (submission, edges, dilemmas), six dilemmas (pin to head-and-arm choke, foot sweep, arm drag, short choke).
- **Submissions fleshed out**: waki-gatame (armpit as fulcrum, wrist pull, early/late), calf slicer (wedge in the calf crease, heel to buttock, kneebar fallback), bicep slicer, RNC, guillotine family, anaconda (far-armpit thread) and d'arce (near-arm thread), plus every entry that had a sub-25-character early/late counter.
- **Fixes**: `chicken-wing` no longer aliased "double wristlock" (that is the kimura); SLX no longer described with "their ankle on your hip" and no longer aliased "ashi"; saddle alias "cross ashi" and ashi alias "straight ashi" removed (different positions); `t.back-twister` now starts from back hooks (truck) not body triangle; slam edges' legality corrected; bodylock suplex is legal subject to no head/neck landing.

## Needs a human coach's eye

- Anaconda vs d'arce near/far labelling (sources disagree; seed follows Wikipedia). Early/late counters for chokes and armbars are generic and were not individually sourced; the late escape for the armbar family (direction of forearm rotation) in particular should be checked.
- Direction of rotation for inside vs outside heel hook; the seed deliberately does not state it.
- Whether the bare saddle entanglement is reaping under the IBJJF definition (encoded illegal conservatively).
- Whether a chin-strap crank or crucifix crank is illegal in ADCC (encoded illegal conservatively), and the EBI beginner reading above.
- Gi-only chokes (clock, bow and arrow, loop, baseball bat, paper cutter, cross collar) were only spot-checked for names and grips, not mechanics.
- The remaining lightly written entries (armbars, kimura, americana, omoplata, triangle variants) were reviewed for correctness but left at seed depth.
- Positions, principles and the 290-odd technique/dilemma edges were read for errors; most are plausible but not individually sourced. Re-check the legality notes before 2027-01-01 and before any event: promoters differ and the rulebooks move.

## Outside this scope

`tests/graph.test.ts` (not mine) asserts the old legalities (straight ankle `ok` for white, twister `check` for ADCC, `t.closed-slam` `ok` for sub-only) and now fails at line 11-20.

## Later passes

The 2026-12-07 pass fixed the audit's content errors 12–16 and 26 here (kimura early counter and
prerequisites, americana wrist/elbow path, can-opener counters, anaconda/d'arce edge text, bicep-slicer
flexion, mount turn-to-knees framing) and fleshed out the thin entries (wrist lock, back triangle,
neckties, gogoplata, bulldog, chicken wing, estima, knee slicer, banana split, twister, crucifix and
chin-strap cranks, gi chokes). Sources and the coverage report are in `src/rpg/world/REVIEW.md`,
section "Content corrections and submission coverage (2026-12-07)".

A live teaching session (Claude Opus, 2026-12-07) flagged `s.kimura.late`: it relied on peeling the
grip at the thumb once the figure-four was already behind the back, when a peel rarely works. The peel
moved to `early` (before the grip closes). `late` is now: move your body with the rotation so the
shoulder does not twist alone, and tap early. This is standard coaching, but still unverified against a
named source, like the rest of the seed.
