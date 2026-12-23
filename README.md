# Amrut Ice-Pops website

A single-page site for Amrut Ice-Pops (Drive In Cinema Rd., Ahmedabad), built with React, TypeScript and Vite. Orders go through WhatsApp.

**New developer? Start with [DEVELOPER-GUIDE.md](DEVELOPER-GUIDE.md)** — a short handover: how to run it, where to change things, and how the 3D works.

## Run it

```powershell
npm install
```

```powershell
npm run dev
```

The dev server runs at http://localhost:5173.

```powershell
npm run build
```

`npm run build` type-checks the code and writes the finished site to `dist/`. You can upload that folder to any static host, such as Netlify, Vercel, Cloudflare Pages or GitHub Pages.

```powershell
npm run preview
```

`npm run preview` serves the built `dist/` folder locally so you can check it before you upload.

### Testing switches

- `?force3d` turns the 3D scene on even when Data Saver is on, It's only for testing.
- `?tier=low|mid|high` forces a performance tier (see "Performance" below).
- In `npm run dev`, `window.__amrut.snap()` jumps the 3D scene straight to the pose for the current scroll position (useful for screenshots).

## Where to change things

| What | File |
|---|---|
| Prices, pack size, flavours and their colours (page, wrapper, ice), delivery text, phone number, Instagram link, WhatsApp message | `src/data/site.ts` |
| Scroll story text and the order flavours appear in | `src/data/site.ts` → `story` |
| Per-flavour showcase settings: label, colours, lights, entrance/exit path, camera move, explosion pattern, piece types and counts, text timing | `src/data/flavourScenes.ts` |
| Chapter lengths and the finale window | `src/scroll/ScrollStoryController.ts` |
| Party Pack (hidden for now): set `available: true` and fill in `pieces` | `src/data/site.ts` → `partyPack` |
| Gujarat availability map: cities, marker colours, label placement | `src/components/Delivery.tsx`; the outline and city positions are in `src/data/gujarat.ts` |
| Page title, description, social sharing tags | `index.html` |
| Colours, fonts, layout | `src/styles.css` |
| 3D pop and pouch models | `src/three/ProductPackaging3D.ts` |
| Explosion pieces (cumin, slices, petals, droplets, ice) | `src/three/FlavourExplosion.ts` |
| Chapter poses, camera, finale layout | `src/three/FlavourScene.ts`, `ProductCameraController.ts`, `MixedPackFinale.ts` |
| 3D scene: renderer, lights, poses for hero / story / explorer | `src/three/experience.ts` |
| Product images | Replace the photos in `src-assets/`, then run `npm run images`. That also rebuilds the 3D textures in `public/textures/` (`scripts/prepare-textures.mjs`). The flavour sheet `flavours.webp` must keep the pops in the same left-to-right order, or update the crop lists in both scripts |

## How it works

**One canvas, one scroll listener, one flavour state.**

- A single fixed WebGL canvas sits behind the page text. The same 3D pouch and five pops travel through three places on the page: the hero, the pinned story and the flavour explorer. Each place has an empty HTML box (`.hero-visual`, `.story__stage`, `.flavours__stage`); the scene measures that box every frame and fits the product into it, so layout stays in CSS and works at every width.
- `src/scroll/controller.ts` is the only scroll listener. It is passive, caches section positions (re-measured on resize), and hands one sample per animation frame to its subscribers. React never re-renders on scroll: subscribers write CSS variables or class names directly.
- `src/state/flavourStore.ts` holds the active flavour. The 3D pops, the explorer, the story text, the page tint (`--tint`) and the picker buttons all read and write this one value.

**The scroll story** (`#story`, about 10 screens tall, pinned with CSS `position: sticky`, so the page scrolls normally, with no hijacking):

Five chapters, one flavour each, in this order: Jeera Masala, Kachi Keri, Orange Blast, Rose (Gulab), Mango. Then the Mixed Pack finale. Each chapter takes the same share of the scroll and has five steps:

1. **Entrance.** The pop arrives from the side or from behind the camera. Each flavour has its own path.
2. **Rotation.** The pop turns to show its front, side and back, the camera moves closer, and it settles at a hero angle.
3. **Explosion.** Real 3D pieces burst around the pop, each set drawn as one InstancedMesh:
   - **Jeera:** cumin seeds, spice flecks and ice in a puff.
   - **Kachi Keri:** raw-mango slices, green droplets and ice shards in a slice burst.
   - **Orange:** orange wheels and juice droplets in a splash.
   - **Rose:** cupped petals swirling with pink droplets.
   - **Mango:** mango cubes and slices with golden droplets in a bloom.
4. **Info.** The panel shows `0X/05`, a short label, the name word by word, and the description. It sits in the left column, or in a card at the bottom on phones, so it never covers the pop.
5. **Exit.** The pop leaves as the next one enters. The background colour, fog and lights blend to the next flavour.

**Finale.** The pouch rises into the centre and all five pops fly to their places around it. The panel shows the five names, "20 Ice Pops / 5 Flavours / ₹100" and the Mixed Pack WhatsApp button (from `mixedPack` in `site.ts`).

**Same scroll position, same frame.** Every pose, camera move and explosion piece is calculated from the scroll position alone. Explosions use seeded random numbers, so scrolling back plays everything in reverse and any position always looks the same. Damping only smooths the motion on top of that. I checked this by recording the product transforms scrolling down and comparing them scrolling back up: they matched at all six points tested.

**Why there is no GSAP.** The existing scroll controller already maps scroll position to progress and scrubs the animation, so ScrollTrigger would only have added a second scroll system and about 40 KB.

**What the 3D packaging is made of.**
- **Pops.** Rounded, thick tubes, with crimped and semi-transparent seals at top and bottom, a glossy film material (clearcoat), the ice tip and the torn paper liner. The wrapper texture is cut from the supplied flavour photo, so the "AMRUT ICE-POPS" print is the real artwork.
  - Where fruit in the photo covered the bottom of a wrapper, that part is filled with the same wrapper's own background pattern.
  - The back of each pop uses only that pattern, with no text, because the photos don't show the back.
- **Ice tip.** It uses the original 3D shape and the real ice photo from the cinematic version. There is no bite.
- **Pouch.** A soft pillow shape with thickness, folded side gussets, crimped top and bottom seals and light wrinkles.
  - The front texture comes from the front pouch photo.
  - The back texture comes from the photo of the back of the pack.

**Delivery map.** "Now available in Gujarat" uses a real state outline: GADM-based boundaries from `github.com/geohacker/india`, simplified to about 1 km and projected to scale. Ahmedabad, Vadodara and Surat sit at their real latitude and longitude.
- Each city has a brand-coloured pin, a pulse and a label. A dashed route joins the three cities.
- City chips sit under the map for quick reading.
- To rebuild the outline, run `scripts/gujarat-map.py` (instructions at the top of the file).
- The map shows no addresses, delivery radius or delivery times.

**Flavour explorer:** the active pop is large and in front, the others step back; switching spins the new pop once. Clicking a 3D pop picks it (ray-casting), and the buttons support arrow keys, Home and End.

## Performance

- The first screen is plain HTML with a preloaded pouch photo. About 79 KB of code (gzipped) loads up front; the 3D scene is a separate 157 KB file that loads only after the page has loaded and the browser is idle.
- No model files: pops, pouch and explosion pieces are built in code. The photo textures in `public/textures/` total about 630 KB, and the 3D scene loads them only after the page is ready.
- Explosion piece counts scale with the tier (high 100%, mid 60%, low 30%). Glass-like ice is used only on high.
- Rendering pauses when no 3D section is on screen (IntersectionObserver) and when the tab is hidden.
- Device tiers (picked from CPU cores, memory and screen size): **low** has no shadows, simpler materials, 50 frost particles and pixel ratio up to 1.25; **mid** 140 particles, up to 1.6; **high** 280 particles, up to 2. If frames get slow, the pixel ratio steps down automatically.
- Cursor tilt is on only for a mouse or trackpad.

## Fallbacks and accessibility

- No WebGL, Data Saver, or a renderer that fails to start: the static product photos stay, the story still runs with photos, and everything else works the same.
- If the GPU drops the WebGL context mid-visit, the page switches to the photos without a reload.
- **Reduced motion** (for example, Windows "Animation effects" turned off) is **ignored by the owner's choice**. Every visitor gets the full animated 3D experience:
  - floating and rotating pops, drifting frost and cursor tilt;
  - count-ups, text reveals and map pulses.

  To honour the OS setting again, set `FOLLOW_OS_REDUCED_MOTION = true` in `src/lib/env.ts`. The 3D then stays on screen, but idle motion and CSS animations stop.
- **No 3D** (no WebGL or Data Saver): the story runs with photos.
- The canvas is `aria-hidden`; all text, prices and buttons are real HTML. The story has a visually hidden heading, and the pack counters keep the final numbers in the HTML for screen readers and search.

## Tested

Tested at 360, 390, 768, 1024 and 1440 px wide, with 3D on (`?force3d`) and off. At every width the page never scrolls sideways, and every WhatsApp link goes to `wa.me/919213693704` with the order message.

- Story: each of the five chapters checked at entrance, explosion and info, plus the finale. Every chapter shows only its own flavour, the explosions all look different, and the text sits beside the pop, never on it. Scrolling backwards gives the same frames as scrolling forwards.
- Explorer: all 5 flavours via buttons, arrow keys and clicking a 3D pop; the tint, name and 3D pops follow.
- WebGL failure: a renderer that can't start and a context lost mid-visit both fall back to the photos.
- `npm run build` passes (TypeScript strict).

- Gujarat map at 1440, 390 and 360 px: no labels overlap and nothing scrolls sideways. The delivery WhatsApp button still works.

Not tested on a real phone or a low-end GPU: the testing browser here runs animation frames very slowly, so smoothness (frame rate) still needs a check on real devices.

## Needs client confirmation before launch

**Brand assets**
1. **Logo file.** The current logo is cropped from a photo of the box top, so it has a blue background. Get the original logo as a transparent PNG or SVG.
2. **Clean pack photo.** The pouch image is cropped from a product photo. A transparent PNG of the pouch front, ideally at least 1500 px tall, would give a sharper image and a better 3D texture.
3. **Social image.** `public/og-image.jpg` is made from the "tubes on ice" promo. When the domain is known, change `og:image` in `index.html` to a full URL (`https://<domain>/og-image.jpg`), because WhatsApp and Facebook need a full URL to show the preview.

**Product details**

4. **Tube size.** The pouch photo says **65 ml × 20 pops**, but the printed pouch artwork says **60 ml × 20 pcs (1.2 L)**. The site doesn't show ml yet. Confirm which size is current.
5. **Flavour names.** The box says "Orange" and "Kaccha Aam". The site uses "Orange Blast" and "Kachi Keri" as the brief asked. Confirm the client is happy with these names.
6. **Ingredient claims.** "Made with RO water and sugar" is shown exactly as the brand writes it. The packaging also lists stabilisers, preservatives, permitted colours and flavourings, and says "contains no fruit juice or pulp". So the site never says "only" or "natural", and doesn't suggest there is real fruit in the pops. Keep new copy within the same limits.

**Business details**

7. **Delivery.** The site doesn't show the exact pickup address, charges beyond 5 km, minimum order, or the full T&C text. It asks customers to confirm these on WhatsApp.
8. **Party Pack (₹500).** It's hidden until the client confirms it's still sold and how many pops it has.
9. **Instagram photos.** Images from the two Instagram posts in the brief were not pulled into the site. It uses the product photos supplied directly. If the client wants those post images used, send the original files.

## Files

```
src/data/site.ts          all editable content
src/components/            Header, Hero, HeroVisual, Story, FlavourExplorer, MixedPack, Delivery, Footer, MobileOrderBar, Experience3D, CountUp
src/scroll/               scroll controller + ScrollStoryController (chapter timeline)
src/state/flavourStore.ts shared active-flavour state
src/lib/env.ts            3D / reduced-motion / device-tier checks
src/three/                lazy-loaded Three.js scene: experience.ts, ProductPackaging3D, FlavourExplosion, FlavourScene, MixedPackFinale, ProductCameraController
scripts/prepare-images.mjs crops and compresses the client photos
src-assets/               original client photos (not served)
public/                   served images, favicon, social image
```


## Improvement phases
The audit and the gap list are in `docs/IMPROVEMENT-REPORT.md`, along with the questions for the client.

- **Phase 1, conversion (done):**
  - **New FAQ section** (`src/components/Faq.tsx`). Its questions and answers live in `faq` in `src/data/site.ts`.
  - **Delivery section:** now has three "how ordering works" steps and a note for Vadodara, Surat and addresses outside the free 5 km area. These texts are `delivery.steps` and `delivery.wider` in `src/data/site.ts`.
  - **"₹5 a pop":** added in the hero and the Mixed Pack, worked out from the pack price as `perPop()`.
  - **Mobile order bar:** now has a tap-to-call button and a shorter "Order now" button.
  - **Footer:** now links to the FAQ.
- **Phase 2, product discovery (done):**
  - **Story rail:** the numbered dots on the 3D showcase are now buttons. Each one scrolls to its flavour chapter, or to the Mixed Pack finale.
  - **Flavour deep links:** `/#flavour-<id>` opens the flavour explorer on that flavour, for example `/#flavour-kachi-keri`. This is useful for Instagram bios.
  - **Explorer:** its WhatsApp order message names the flavour being viewed (`orderMessageFor` in `src/data/site.ts`). It also shows a line saying the flavour is in the Mixed Pack.
  - **Header:** it highlights the section you're in and has a FAQ link, shown on screens wider than 500 px.
- **Phase 4, technical quality (done):**
  - **Structured data:** `src/components/StructuredData.tsx` adds search-engine JSON-LD for the business (LocalBusiness), the Mixed Pack (Product) and the FAQ (FAQPage). It uses the same data as the page.
  - **`public/robots.txt`:** allows all crawlers.
  - **Readability:** small blue labels are darker for WCAG AA contrast.
  - **Logo link:** has an accessible name.
  - **When the domain is final:** add `url`, a canonical link, `og:url` and a `sitemap.xml`.
- **3D motion restore (10 Dec 2026):**
  - **Cause:** the 3D models, scenes, bursts, camera and scroll code were never removed; they match the last approved cinematic version, plus the polish and bite changes that were asked for. The missing movement came from the computer's "reduce motion" setting, which froze idle floating and rotation, cursor tilt, count-ups and every CSS animation.
  - **Fix:** that setting no longer calms the site (`FOLLOW_OS_REDUCED_MOTION` in `src/lib/env.ts`).
  - **Kept:** all improvements, the map, the FAQ, and SEO are unchanged.
- **3D restored to the 4:13 PM version (10 Dec 2026, by request):**
  - **Copied back from that version:** `src/three/experience.ts`, `ProductPackaging3D.ts`, `FlavourExplosion.ts` and `src/components/Experience3D.tsx`.
  - **What it brings back:**
    - the original cinematic 3D movement, camera and bursts;
    - the original ice tops, wrapper opening, shadows and texture filtering.
  - **Removed with it:** the later bite, frozen-ice texture and 3D quality polish.
  - **Already identical, left as they are:** every other 3D file (scenes, camera controller, poses, scroll controllers, flavour data, textures).
  - **Kept from now:**
    - all site improvements: FAQ, delivery steps, the Gujarat map, conversion and mobile changes, the story rail buttons, flavour deep links, SEO and contrast fixes;
    - the setting that keeps the 3D and its motion on when Windows "Animation effects" is off.
- **`?no3d` removed (10 Dec 2026, by request):** the URL switch no longer turns the 3D off. Phones and browsers that can't run 3D (no WebGL) still get the photo version automatically, so the site never breaks for them.

## Cinematic journey + no prices + bitten tops (11 Dec 2026)

- **No prices anywhere:** ₹ amounts, the per-pop line, the price stat, the order-bar price, the price in the structured data (`offers`) and in `index.html` meta are removed from the data and UI (not hidden with CSS). Pack details stay: 20 ice pops, 5 flavours.
- **Bitten tops:** every pop has its own small bite (2–3 tooth marks, corner, size and slant from a fixed seed per flavour, so it never changes between visits). It is real 3D geometry in `src/three/ProductPackaging3D.ts`, with the frosty ice material.
- **Page order (one continuous scroll, no scroll-jacking):**
  1. **Welcome** (`Hero.tsx`, pinned): brand, headline, two buttons, pops floating in the background.
  2. **Meet the ice pops:** the pops fly in one by one into a row.
  3. **The pack:** the pouch rises and turns from its side to its front; the pops gather round it (ends on the original hero composition).
  4. **Five-flavour journey** (unchanged story) and the flavour explorer.
  5. **Gujarat map** (unchanged).
  6. **Closing pack** (`MixedPack.tsx`): 3D pouch with the pops fanned behind it, brand line, WhatsApp order, Instagram, phone, address. Then FAQ.
- 3D: still one canvas and one scroll controller. New anchors `.intro__full` (welcome) and `.pack__media` (closing pack); poses in `experience.ts` (`introPose`, `finalPose`), all driven by scroll progress, so scrolling back reverses them.

## Product journey (11 Dec 2026, second pass)

Opening (`Hero.tsx` + `introPose` in `experience.ts`), all driven by scroll, reversible:
1. **Welcome** "Bachpan Vali Khushi Ka Swad." The pops fly in once on load and float round the headline. Their spots are worked out from the headline block's own box every frame (side margins on wide screens, above/below on narrow ones), so they never sit over the text or buttons. The welcome text fades with the first bit of scrolling, before any pop moves.
2. **Assemble:** the pops line up upright above the Mixed Pack and slide into it one by one. "Five Flavours. One Amrut Pack."
3. **Pack reveal:** the pack makes a slow full turn (front, back, front), then a small lift and pulse.
4. **Emerge:** the pops come up out of the top of the pack one by one into an arc while the backdrop takes each flavour's colour. "A World of Flavours." The empty pack sinks away.

Flavour chapters (`FlavourScene.ts`, `flavourScenes.ts`): entrance and turn are quicker; each chapter's number, name and description now appear as the product settles (l 0.16) and hold with the product and burst until it leaves (0.88).
Brand message: the end of the flavour story reads "Har Season, Amrut Ka Swad." / "No Season. Just Happiness."

## Pack assembly + three-city delivery (2026-12-11)
- **Pack mouth:** `createPouch` has `setOpen(0..1)`. It parts the top edge into a lens-shaped mouth (front lip forward, back lip back, closed at the side seals) and shows a silvery inner film. Only the top of the bag moves; the printed artwork and UVs are unchanged.
- **Clipping:** each pop has `setClip(plane)`, a real clip plane at the pack's mouth (`renderer.localClippingEnabled`). A pop going in is cut at the mouth, so it disappears inside; coming out, the ice tip appears first. No opacity tricks.
- **Choreography** (`introPose` in `src/three/experience.ts`, intro progress p): pack rises 0.18–0.30 and opens; pops enter one by one 0.31–0.58; full-pack turn 0.585–0.675; pack settles 0.665–0.725; pops emerge one by one 0.72–0.96 and crown the pack. All scroll-driven and reversible.
- **Delivery:** heading "Now expanding across Gujarat" + "Bringing Amrut Ice-Pops closer to you." City status lives in `delivery.cities` in `src/data/site.ts`. All three are 'available', based on the site's existing copy; set a city to 'soon' to show "Coming soon" (dimmed pin, no pulse).

## Pack: together in, one by one out (2026-12-11, second pass)
- **Pouch finish:** the laminate is now satin (roughness 0.52, clearcoat 0.35 at roughness 0.32, specular 0.28, env 0.7) instead of a mirror clearcoat, so the top no longer blows out. The inner film of the mouth is a darker silver. Scene lighting and tone mapping are unchanged.
- **Entry:** all five pops leave their waiting spots at the same time (left to right in the same order as their spots in the mouth, so no paths cross), each on its own arc and spin. They line up over the mouth in two staggered rows and slide in together, cut at the mouth by the clip plane. They are never shrunk or faded; a pop's size is `POP_S` from waiting to settling.
- **Exit:** one pop at a time, in story order. It rises out of the mouth ice-tip first, comes forward with one turn to its presentation spot, and only then does its number, name and line show (`.intro__flav` in `Hero.tsx`). Then it moves up into the crown before the next one starts. On phones the presentation spot and crown pull in towards the pack.
- **Timeline:** `src/scroll/introTimeline.ts` holds the numbers (`INTRO_T`, `SLOT`), shared by the 3D scene and the page text.
- **Delivery:** "Now available in three cities"; all three are Available. The 5 km free delivery is labelled Ahmedabad only. Vadodara and Surat say: "Message us on WhatsApp to confirm delivery availability for your address." WhatsApp order messages no longer say "in Ahmedabad".

## Pack exit: all five together (2026-12-11, third pass)
- **Exit:** all five pops come out of the pack together on one shared timeline (`INTRO_T.exit` = 0.64–0.86 in `src/scroll/introTimeline.ts`), with no stagger. They rise out of the mouth side by side, ice tips first, cut at the mouth until clear. From `EXIT.fan`, each fans out on its own arc and its own direction of turn into the crown above the pack. All five finish at the same moment.
- **Afterwards:** from 0.86 to the end of the opening the five float in the crown. The opening shows no single flavour; its per-flavour cards and flavour tint were removed. The one-at-a-time flavour story (Jeera, Kachi Keri, Orange Blast, Rose, Mango, with explosions) is the next section, so it can only start once every pop is out and settled.
- **Unchanged:** the together entry, the pack turn, models, packaging, lighting and camera.

## Five-flavour showcase layout (2026-12-11)
- **Desktop empty space, the cause:** the story's sticky frame is a CSS grid, and the rail `<nav>` was an in-flow child without a grid position. It created a second implicit row, and the free height was split between the two rows, so the 3D stage got only about half the screen (474 px of 1080). Every child is now placed explicitly: rows `minmax(0,1fr) auto`, with the stage in row 1 at full height and the flavour boxes in row 2. On phones the column is `minmax(0,1fr)`, so the sideways box rail can't widen it.
- **Three zones:** information top-left (number, label, name, line), the product filling the right/centre column, and five flavour boxes plus a Mixed Pack box along the bottom.
  - The boxes highlight the flavour on stage, show the ones already seen, and jump to a flavour on click.
  - On phones the layout is information on top, product in the middle, and a swipeable box rail that keeps the active box in view.
- **Linked to 3D:** each chapter's product now enters from its own box (`chapterPose(..., origin)`; the box centre is measured every frame and converted into the story frame). It grows from small as it rises into the hero spot.
- **Framing:** `STORY_BOUNDS` = 3.1 × 3.9, so the product fills about two thirds of the stage height. It eases back to 3.5 × 4.4 for the five-pop finale.
- **Scroll length:** the story is 720svh (680svh on phones), down from 1040svh, which is about one screen of scrolling per flavour. Each flavour's text shows from 0.12 to 0.92 of its chapter, so hand-overs between flavours are short.
- **Type:** Baloo 2 (600–800) for headings and flavour names; Nunito (400–800) for body text, descriptions and small uppercase labels. Both are loaded from Google Fonts in `index.html`.

## Hero composition and typography (2026-12-11)
- **Five-pop layout** (`layoutWelcome` in `src/three/experience.ts`): it's measured every frame from the welcome text's *ink box*, meaning the actual lines of text and the buttons, not the wider block.
  - All five pops share one on-screen height (±4%), so none looks accidentally small.
  - Each is clamped to stay fully on screen, with a margin from the edges and under the header.
  - Wide screens: two on the left (upper, lower) and three on the right in a zig-zag (inner, outer, inner).
  - Narrow screens: two above the text and three below.
- **Float:** each pop has its own period and phase, small amplitudes, and a tiny sideways drift, so no two move in step.
- **Type:**
  - eyebrow: tracked Nunito 800 between two fine rules;
  - headline: Baloo 2 800, set on two lines ("Bachpan Vali" / "Khushi Ka Swad."), with **Khushi** in the rose accent (`hero.headlineAccent` in `site.ts`);
  - supporting line: Nunito 600;
  - buttons: equal widths;
  - tagline "Har Season, Amrut Ka Swad." (from `story.finale.title`), small, in brand blue between two ✦.

## Scroll pacing (2026-12-11)
- **Opening:** measured stage by stage, it had idle stretches: a gap after the pops went in, another before they came out, and a long settled tail (14% of the opening).
  - All stage times now live in `INTRO_T` (`src/scroll/introTimeline.ts`). Stages follow on with no gaps, and only a short hold is left at the end.
  - The opening section is 448svh, down from 540svh, so its pinned scroll is 3.48 screens instead of 4.4 (−21%).
  - The text beats (`INTRO_BEATS`), the welcome fade and "Discover Amrut" use the same timeline.
- **Flavour story:** 600svh, down from 720svh (570svh on phones, down from 680svh), so 5.0 screens of scroll instead of 6.2 (−19%).
  - Each flavour still gets its full entrance, turn, burst, text and exit, in about 0.86 of a screen.
  - No timings inside a chapter changed; they are fractions of the chapter.
- **Total** from the top to the end of the story: 9.5 screens instead of 11.6.

## Flavour section balance (2026-12-11)
- **Information block:** shrink-wrapped and centred horizontally in the left column, and vertically centred on the product (both share grid row 1). The text stays left-aligned, keeping a two-column composition.
- **Type:** the flavour name is larger (`clamp(3rem, min(6.4vw, 10.5vh), 6.8rem)`), with a short bar in the flavour colour under it. The description is narrower (24ch) and uses `text-wrap: pretty`.
- **Flavour boxes:** the bottom row has a little more padding (safe-area aware) and room above for the active box's lift. On short windows (900 px wide or more, at most 680 px tall) the boxes are more compact; checked fully visible at 1366×620.
- **Phones:** unchanged layout (text on top, product, swipeable boxes), with the colour bar centred.

## Full audit (2026-12-11)
See `docs/AUDIT-2026-12-11.md`. Fixed:
- the story's flavour boxes fade out as the section scrolls away (`--leave` / `.is-left`);
- on tablets (768–899 px) there's no space reserved for the phone order bar;
- one wording for the Ahmedabad offer.

Visual refinements (B) and optional enhancements (C) are waiting for approval.
- Audit B1–B5 done (see `docs/AUDIT-2026-12-11.md`): quicker finale-to-picker hand-over, stacked city cards on phones, repeated delivery note removed, more finale headroom.

## Mixed Pack refinement & brand typography (2026-12-11)
- Bitten tops: the tall, jagged white paper liner is replaced by a low, clean collar of the wrapper's own translucent, flavour-tinted film (`collarGeometry` in `ProductPackaging3D.ts`). The ice, its seeded bite (different per pop) and the seals are unchanged.
- Story finale: the five pops form a symmetrical fan behind the pouch — Jeera (left outer), Kachi Keri (left inner), Orange Blast (centre, highest), Rose (right inner), Mango (right outer) — all at one size (`SLOTS` in `MixedPackFinale.ts`). The closing Mixed Pack section already used this order.
- Pouch: artwork, window and material unchanged; texture filtering sharper on the high tier (anisotropy 16).
- Typography: one accent word per section heading in a flavour tone (`src/components/Accent.tsx`, `--tone-*` colours in `styles.css`); tighter, larger h2s; compact tracked uppercase labels; editorial numbers (mango/orange "20 · 5" on the pack section). No wording changed.

## CTA, spacing & FAQ refinement (2026-12-11)
- "See every flavour" → "Explore all flavours": filled navy button (rounded rectangle), arrow-up-right icon that nudges on hover, "01 — 05" beside it. Same destination (#story).
- Mixed Pack → FAQ: the dead navy band came from the pack section's 96px bottom padding under its taller 3D column. Bottom padding reduced; the FAQ now starts with a rounded top that overlaps the navy edge, and has its own top padding (its heading used to sit right on the edge).
- FAQ: centred head with even spacing, 780px column, consistent card padding/radius/shadow, drawn plus→minus icon, readable answers (62ch, 1.6 line height), smooth open/close via `::details-content` (Chrome 131+; elsewhere it opens instantly). First answer open by default and several may be open at once, as before.
- Like the rest of the site, these animations play even when the OS asks for reduced motion (see FOLLOW_OS_REDUCED_MOTION).

## Five-pop fan symmetry behind the pack (2026-12-11)
- Cause of the lopsided fans: the pops stand behind the pouch while the pack sits left (closing section) or right (story finale) of the screen centre, so perspective pulled every pop towards the middle of the screen — one side sank behind the pouch, the other stuck out. `screenTrue()` in `experience.ts` now places those objects by their own depth so the layout lands exactly where it is designed on screen, and turns each pop by its viewing angle so mirrored pops also look mirrored. Real depth, size cue and occlusion behind the pouch are kept.
- Story finale `SLOTS` are exact mirror pairs again (the earlier hand-nudge of the right pair is gone); arrival timing is symmetric (centre first, then each pair together, one easing) and the fly-in and last slow turn are mirrored. The closing pack's arrival spin is mirrored too.
- Measured at 1440×900 (centre offsets from the pouch, px): story −241/−135/−1/+133/+238; closing −150/−73/−1/+71/+148. Also checked at 1366×768 and 1920×1080; reverse scrolling gives identical positions. `__amrut.boxes()` (dev testing aid) returns the on-screen boxes used for this.

## Pack zoom, finale typography & realism polish (2026-12-11)
- Bigger pack scenes via camera framing, not model scaling: the story finale dollies in (`FIN_ZOOM` 0.2, applied in full) with a small drop (`FIN_LIFT` 0.3) so the fan tops clear the header; the closing Mixed Pack rests at zoom 1.16 with a small lift. Pouch width at 1440×900: story 298→349px, closing 229→266px. Fans stay symmetric (screenTrue).
- Finale card: larger, tighter brand headline; compact tracked eyebrow; flavour names as small chips with their flavour dot; stats on a hairline divider. Pack section: title capped at 13ch, lede 38ch with more line height, more even stat spacing. No wording changed.
- Realism, kept subtle: wrapper film has a softer, wider clear-coat highlight (less plastic glint); key-light shadow map 2048/1024 for crisper contact shadows; ground contact shadow a touch stronger (0.07→0.1).

## Headline update (2026-12-11)
- Hero headline is now "Bachpan Wali Chuski Ka Swaad." (`hero.headline` in `src/data/site.ts`; "Pepsi" was swapped for the site's own word "Chuski" because Pepsi is a registered trademark), broken as "Bachpan Wali / Chuski Ka Swaad." with "Chuski" in the rose accent (`hero.headlineAccent`). Checked clear of the floating pops at 1440×900, 1366×768 and 375×812.
- WhatsApp and "Discover Amrut" buttons get the same gentle hover lift as the navy CTA.

## Brand typography system (2026-12-11)
- Kept Baloo 2 (display) + Nunito (text/UI); compared against Manrope + Nunito and Baloo 2 + DM Sans — Baloo's rounded, friendly shapes carry the nostalgic "chuski" brand, Nunito's rounded terminals match it at small sizes, and both are already loaded, so no new font requests.
- Over-bold cause: buttons and navigation were set in Baloo 2 at 800 (its heaviest), most headings and labels were 800, and ~15 small labels used the display font. Now: Baloo 2 only 600/700 for headings, brand lines and big numbers; Nunito 400/500/600/700 for paragraphs, nav, buttons, labels and footer; no 800 anywhere.
- Tokens in `:root` of `styles.css`: `--font-display`, `--font-body`, `--fw-*` (400–700), `--fs-display/h1/h2/h3/h4/body-lg/body/body-sm/nav/btn/btn-lg/caption/eyebrow`, `--lh-*`, `--ls-*`. Components use these instead of one-off values.
- Google Fonts request trimmed to exactly what is used (Baloo 2 600;700, Nunito 400;500;600;700 + italic 600, display=swap); `font-synthesis: none` prevents faux bold/italic.

## Hero enhancement (2026-12-14)
- Welcome atmosphere (`.intro__atmos` in `Hero.tsx`, CSS after `.intro__full`): a soft warm light behind the headline, two slow-drifting hazes (mango top-left, rose bottom-right) and six small brand-tinted sparkles near the edges (four on phones). All sit behind the 3D canvas and fade out with the welcome text (same `--ip` formula), so later beats are unchanged.
- 3D welcome pops (`introPose` in `experience.ts`): a gentle per-pop cursor parallax (`par`, eased; about 9 px at most, a little more for nearer-looking pops, plus a slight turn towards the cursor; off on touch screens) and a scroll drift (outward and up as the welcome text lifts away; pure function of scroll, so it reverses exactly). Measured at 1440 × 900 with the cursor in every corner: pops stay ≥ 17 px from the text and ≥ 42 px from the screen edges.
- Hero CTAs: "Discover Amrut" fills navy on hover, WhatsApp gets a deeper green glow; both lift 2 px with a soft shadow. Header nav links get a growing underline on hover; the logo tilts slightly.
- No new libraries (no Framer Motion): CSS keyframes and the existing three.js loop. The site still ignores the OS reduced-motion setting by the client's choice (`FOLLOW_OS_REDUCED_MOTION` in `src/lib/env.ts`).

## Hand-drawn doodles (2026-12-14)
- Reusable SVG set in `src/components/Doodles.tsx`: Sun, Cloud, MangoSlice, OrangeSlice, MeltingPop (with a drip), LoopArrow, WavyLine, InkStar. Navy ink outlines over flat brand fills; one shared filter (`InkDefs`, rendered once in `App.tsx`) roughens the lines so they read as hand-drawn. No emoji, icons or fonts added.
- Hero (inside `.intro__atmos`, behind the 3D, fading with the welcome text): sun top-left, cloud top-right, two ink stars, a melting pop between the two left pops, mango and orange slices along the bottom. A looped arrow draws itself towards "Discover Amrut" and a mango wavy line draws under "Chuski". Positions were measured at 1366, 1440 and 1920 wide: no doodle touches the text, the buttons or a pop. Phones keep only the sun and one star (the arrow hides under 720 px).
- Motion: each doodle fades in, then either floats, gives an occasional small turn (fruit) or twinkles, out of step; doodles lean a few px with the cursor (mouse screens only, `--mx`/`--my` set in `Hero.tsx`).
- Extended lightly: wavy underlines under "bachpan" (flavour picker) and "chuski" (Mixed Pack), drawn as the heading scrolls into view (`animation-timeline: view()`; browsers without it show the line already drawn), and a small melting pop + star after the footer tagline.

## Illustrated hero, official logo and phone menu (2026-12-14)

- Official logo: `public/images/amrut-logo.webp` (site) and `amrut-logo.png` (full size, used in the search data). The favicon is made from it. The old `logo.webp` is no longer used.
- Welcome scene: `src/components/SummerScene.tsx`, separate SVG layers behind the 3D pops (sky, rooftops and water tower, clouds, smiling sun, kite, leafy branch, terrace wall, cat, four children). Placement and the small-screen version are under "Welcome scene" in `styles.css`.
- "Chuski" sits on a white brush swash with mango ticks (`Hero.tsx`).
- Pop shadows: on the welcome screen every pop gets the same soft drop shadow from one light (`popShadows` in `experience.ts`); the ground shadow takes over once the pops head for the pack.
- Pop layout now has three arrangements: wide screens (two left, three right in a zig-zag), mid widths such as 1024 px (one column each side) and narrow screens (above and below the text; portrait tablets keep the children in view).
- Phones (under 768 px): the header shows the logo, a WhatsApp shortcut and a menu button; the links and an "Order on WhatsApp" button open in a panel.

## Swipe in the flavour picker (2026-12-14)

- In "Find your bachpan flavour", swipe (phone) or drag (mouse) sideways on the pops to go to the next or previous flavour; there are also small ‹ › arrows with a "Swipe to see every flavour" hint (`FlavourExplorer.tsx`). Vertical swipes still scroll the page.
- The 3D now also wakes up when a page opens straight at a section (for example `#flavour-mango` share links); before, the pops could stay hidden there.

## Scroll sync and no product shadows (2026-12-15)

- Scroll-driven stages (story entrance, turn and exit, pack turn, pops going in and out, finale) now use gentle start-and-stop curves (smoothstep) instead of fast-start ones, so one wheel notch never throws a product across the screen. Story entrance window is l −0.24…0.14, the turn l 0…0.46, the exit l 0.84…1.18; products grow out of their flavour box and shrink away at the end of their exit instead of popping in and out (`FlavourScene.ts`, `MixedPackFinale.ts`, `experience.ts`).
- The 3D follows the scroll position more tightly (about 70 ms smoothing instead of about 125 ms), so it stops when scrolling stops and stays in step with the text.
- Idle sways are smaller, and the flavour picker's spin plays only when a visitor picks a flavour there (not when the scroll story changed the flavour).
- All product shadows are off (ground shadow, welcome drop shadows, and the CSS shadows on product photos). To bring the 3D ones back, set `SHOW_SHADOWS = true` in `src/three/experience.ts`.

## Zero dead scroll (2026-12-15)

- The quiet stretch of each flavour chapter (turn done, pop only drifting) now takes 42% of the scroll it used to, the settled finale tail half, and the opening's end hold is shorter. Every moving stage keeps its scroll distance. Total pinned scroll at 1440 × 900: 8532 → 7578 px. Details and measurements: `docs/SCROLL-TIMELINE-AUDIT.md`.
- Implemented as a pacing map in `src/scroll/ScrollStoryController.ts` (`storyTime` / `storyScroll`); `.story` is now 390vh (373vh on phones), `.intro` 344vh (see the performance pass).

## Brand copy pass (2026-12-15)

- Content inventory, repetitions found and the approved copy: `docs/CONTENT-AUDIT-AND-COPY.md`.
- Each section now has its own headline: "Ek Pack, Paanch Alag Mazze." (into the pack) · "Paanch Chuskiyan, Paanch Mood." (pops out) · "Har Season, Amrut Ka Swad." (story finale only) · "Kaunsa Wala Tumhara Favourite?" (picker) · "Ab Tumhare Sheher Mein Bhi." (delivery) · "Chalo, Ek Amrut Ho Jaaye!" (closing pack). Hero headline stays "Bachpan Wali Chuski Ka Swaad." (owner's choice, not "Pepsi").
- New flavour descriptions (story) and a separate `team` line per flavour (picker), both in `src/data/site.ts`.
- Removed repeats: hero tagline, "pops out" claims line, story finale stats, picker's per-flavour pack line, delivery offer line, FAQ "Still unsure" line, footer claims line. The FAQ button is "Ask us on WhatsApp".

## Scroll latency and length (2026-12-15)

- 3D follows the scroll faster (90% of a step in 30–90 ms, was ~150 ms); scroll listeners no longer restyle whole sections or force a layout every frame (2.31 → 0.12 ms per scroll frame).
- Pinned opening and story are 28% shorter (whole page −15%); every stage and animation kept. Measurements: `docs/SCROLL-TIMELINE-AUDIT.md` (Performance pass).

## Order builder, Motion switch, self-hosted fonts (2026-12-16)

- **Order builder** (`src/components/OrderBuilder.tsx`, in the Mixed Pack section): packs (1–20), city (Ahmedabad / Vadodara / Surat, with that city's delivery note) and an optional area. The green button is a plain WhatsApp link whose message follows the choices. Nothing typed is stored or sent anywhere else; no prices.
- **Motion switch** (`src/components/MotionToggle.tsx`): "Motion: on / off" in the footer and in the phone menu, remembered in the browser (`localStorage` key `amrut-motion`). Off = no idle floating, drifting frost, cursor tilt, doodle or map animations; scrolling still drives everything. Logic: `motionOff()` / `setMotionOff()` in `src/lib/env.ts`.
- **Fonts** are now served from the site (`@fontsource/baloo-2`, `@fontsource/nunito`, Latin only, imported in `src/main.tsx`); the headline weight is in `public/fonts/` and preloaded in `index.html`. No request to Google Fonts any more.
- **Search-engine logo** (structured data) now points to `public/images/amrut-logo-512.png` (272 KB) instead of the 1.2 MB original, which is kept.
- `npm run preview` (config "amrut-prod" in `.claude/launch.json`) serves the production build on port 4173.

## Concept-demo mode (2026-12-16)

This build is a concept for pitching to the brand. `index.html` has `<meta name="robots" content="noindex, nofollow">` (search engines leave it out; link previews still work), and `demo.show` in `src/data/site.ts` shows a "Concept demo" label beside the header logo (wider screens) and a note in the footer. **At launch:** delete the noindex line and set `demo.show` to `false`.

## Pitch extras (2026-12-16)

- **Auto-tour** (`src/components/TourButton.tsx`): "▶ Dekhiye kaise kaam karta hai" under the welcome buttons. The page scrolls itself (opening ~0.3 screen/s, each flavour ~3 s, then quicker) and stops with the order box in view, about 32 s at 1440 × 900. Any wheel, touch, key or click, or the "Stop tour" pill, stops it.
- **Gujarati line** under the headline: `hero.headlineGu` in `src/data/site.ts` ("બાળપણની ચુસ્કીનો સ્વાદ"). Its font is a 5 KB subset of Baloo Bhai 2 in `public/fonts/baloo-bhai-2-gu-line.woff2`. If you change the text, make a new subset (needs Python fonttools, Baloo Bhai 2 600 from Google Fonts / @fontsource):
  `python -m fontTools.subset baloo-bhai-2-gujarati-600-normal.woff2 --text="<new text>" --layout-features='*' --flavor=woff2 --output-file=public/fonts/baloo-bhai-2-gu-line.woff2`
  Have a Gujarati speaker check the line.
- **Loading chip**: until the 3D is ready (slow phones), the welcome shows "Chuski taiyaar ho rahi hai…" (after 0.7 s, so fast devices never see it). It hides itself once the 3D or the static fallback takes over.

## Chuski in 3D (2026-12-16)

> **Switched off (2026-12-17, owner's choice):** the mascot is no longer on the site. The code is kept. To bring it back: set `SHOW_MASCOT = true` in `src/lib/mascot.ts`, add `<Mascot />` back in `src/App.tsx`, and move `src-assets/mascot-web/chuski.glb` to `public/models/` and `src-assets/mascot-web/images/mascot/` to `public/images/mascot/`.

The corner mascot is now the 3D model from `Amrut-Mascot-3D` (`public/models/chuski.glb`, drawn by `src/three/mascot3d.ts` through the page's one renderer). It runs on all screen sizes and has no speech bubble: poses and faces only. The 2D poses below are the fallback when 3D can't start. Details: DEVELOPER-GUIDE.md, "Chuski in 3D".

## Chuski, the mascot companion (2026-12-16)

- `src/components/Mascot.tsx`, lines and poses in `mascot` in `src/data/site.ts`, pose images in `public/images/mascot/` (cut from the character sheet kept at `src-assets/mascot/mascot-sheet.webp`, ~8 KB each).
- Bottom-right companion. It changes pose and says one short line per part of the page: welcome, pack, each flavour in the story and in the picker, delivery, order box, FAQ. It waves bye and steps away over the footer, cheers when a pack is added or the order is sent, and runs along during the auto-tour.
- Leans into the scroll and turns toward the mouse; hop on hover; click for a fun line. The × mutes its messages for the visit. The Motion switch stops bobbing and leaning.
- Under 1280 px wide (tablets, phones) it peeks from the screen edge, steps out only while talking, and never blocks a tap.
- Costs nothing per scroll frame for section tracking (IntersectionObserver + MutationObserver); one tiny rAF only while it leans.
