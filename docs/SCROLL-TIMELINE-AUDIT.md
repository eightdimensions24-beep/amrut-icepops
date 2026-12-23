# Scroll timeline audit (2026-12-15)

Measured in the preview at 1440 × 900 (`?tier=high`), scrolling in 40 px steps and recording how far
the 3D products move on screen at each step. "Still" means the products moved less than 3 px per step.
The site has no GSAP: one scroll controller (`src/scroll/controller.ts`) turns the scroll position
into progress values, and the 3D scene and the HTML text both read them.

## Pinned sections (where scroll drives the animation)

| Section | Animation events (in order) | Still stretch before | Change made | Scroll distance before → after |
|---|---|---|---|---|
| Opening (welcome → pack) | Welcome text lifts away · pops gather round the pack · pack rises and opens · pops go in together · pack turns · pops come out together and fan into the crown | Hold at the end about 190 px | End hold cut from 0.05 to 0.03 beats (`LEN` 0.79 → 0.77 in `introTimeline.ts`); every moving stage keeps its scroll distance | 3132 → 3051 px |
| Each flavour chapter (Jeera, Kachi Keri, Orange Blast, Rose) | Rises out of its flavour box · full turn with camera swing · flavour burst · number, name, description · leaves while the next one rises | 200–280 px where the pop has finished its turn and only drifts | That quiet stretch now takes 42% of the scroll (`storyTime` in `ScrollStoryController.ts`); entrance, turn, burst start and hand-over keep their scroll distance | about 770 → 636 px each |
| Mango (last chapter) | Same as above, then stays for the finale | about 360 px | Same compression | about 770 → 529 px |
| Story finale (Mixed Pack) | Pack rises · five pops fly into the fan · "Har Season" card | Settled tail about 200 px | Tail (last 30%) takes half the scroll | about 652 → 555 px |
| **Total pinned scroll** | | | | **8532 → 7578 px (−954 px, −11%)** |

After the change the longest still stretch anywhere is 80–120 px (one or two wheel notches), and
during it the flavour burst is still flying and the text is on screen.

## Sections that are not pinned

Flavour picker, Delivery (Gujarat map), Mixed Pack, FAQ and footer scroll normally. There is no
pinned or blank scroll in them, so nothing was changed there.

## Checks run after the change

- Every chapter's text panel still appears, in order (Jeera → Kachi Keri → Orange Blast → Rose → Mango → finale), on desktop and at 390 px.
- Scrolling back to the same position gives the same product positions (largest difference 0.001).
- The flavour rail buttons land on the right chapter with its text showing; the `#flavour-rose` link opens the picker on Rose.
- Continuous fast scrolling: about 60 fps, one slow frame of 51 ms.
- No sideways overflow at 390 px; no console errors.
- Not checked: a real phone or a touchpad.

## How it works

`ScrollStoryController.ts` keeps the timeline in even chapter units (so every animation window is
unchanged) and adds a pacing table, `PACE`: stretches of the timeline with a weight (1 = normal
scroll, 0.42 = a quiet stretch). `storyTime()` turns the raw pinned-scroll progress into timeline
progress, and `storyScroll()` is its inverse (used by the rail buttons). The CSS height of `.story`
follows `STORY_SCROLL_SHARE` (390vh desktop, 373vh on phones). To change the pace, edit `QUIET` or
the weights, then set the heights to `100vh + 360vh × STORY_SCROLL_SHARE` (phones: `338vh`).

## Performance pass (later the same day)

Measured at 1440 × 900 in the preview (this screen refreshes at about 165 Hz, so an idle frame is 6 ms).

| Measure | Before | After |
|---|---|---|
| Page work per scroll frame (scroll controller listeners) | 2.31 ms | 0.12 ms |
| 3D frame | 3.8 ms | 3.0 ms |
| Frame time while scrolling the story (median / 95th pct) | 8.5 / 13.3 ms | 6.4 / 11.9 ms |
| 3D reaches 90% of a 100 px scroll step | about 150 ms (old smoothing) | 30–90 ms |
| 3D fully settled after the step | about 0.7 s | 0.10–0.17 s |
| Pinned opening | 3051 px | 2196 px |
| Pinned flavour story | 3627 px (about 636 px per flavour) | 2610 px (about 458 px per flavour) |
| Pinned total | 6678 px | 4806 px (−28%) |
| Whole page | 12695 px | 10823 px (−15%) |

Root causes and fixes:
- The 3D followed the scroll with a soft delay (rate 15/s). Now 30/s: the browser already smooths wheel steps.
- Every scroll frame rewrote CSS variables on the opening and story sections (`--ip`, `--s`, `--leave`, `--sbg1/2`) even when unchanged; a custom property on a section restyles everything inside it. They are now written only when they change, `--leave` on the flavour rail itself, and `--s` / `--ip` stop once their short fade is over.
- The story listener read the section's position with `getBoundingClientRect()` on every frame, forcing a layout. It now uses the controller's measured sizes (`storyBottom`).
- The 3D loop measured the welcome headline every frame for the whole page; now only while the welcome is on screen or the window size changes.
- The pinned opening (439vh → 344vh) and story (503vh → 390vh; phones 479vh → 373vh) are 28% shorter, with every stage in the same order and proportion.
- No duplicate listeners or loops were found: one scroll listener, one 3D loop, one canvas; the loop already stops when no 3D is on screen.

Trade-off: with less scroll per flavour, the hand-over (the next pop growing out of its box) moves further per scroll step (95th percentile 306 px per 40 px, was 233). It is still a continuous move, not a jump.

## Overlapping hand-overs (2026-12-15, later)

- Opening → flavour story: the story's timeline now starts while its section is still sliding in (`STORY_LEAD = 0.25` of a screen, in `ScrollStoryController.ts`; the controller and the rail buttons use it). Jeera arrives as the opening leaves instead of after the section has fully pinned. `.story` is 25vh shorter (365vh, phones 348vh).
- Flavour → flavour: each flavour's text panel now shows from 0.06 to 0.96 of its chapter (was 0.12 to 0.92), so the text gap between flavours shrank from about 0.2 to about 0.1 of a chapter (≈ 30 px). Two panels are never shown together (checked over the whole timeline).
- Opening: the pack's line ("Ek Pack, Paanch Alag Mazze.") now arrives as the pack rises (0.16 beats, was 0.26), overlapping the five pops gathering, so the screen is not text-free for ~480 px after the welcome fades.
- Whole page at 1440 × 900: 10823 → 10598 px. Flavour chapters start at 2700 / 3330 / 3795 / 4245 / 4710 px, finale 5085 px (about 460 px each).
