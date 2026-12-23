# Amrut Ice-Pops: website improvement report

Audit date: 10 Dec 2026. I audited the full site before changing anything:

- `src/App.tsx` and every component;
- `src/data/site.ts`;
- `index.html`;
- `src/styles.css`;
- the 3D experience.

**Rule for everything below:** we only use facts already confirmed on the site or by the client. These are:

- WhatsApp +91 92136 93704;
- the Mixed Pack: 20 pops, 5 flavours, ₹100;
- made with RO water & sugar;
- 100% veg;
- sealed chuski tubes;
- Drive In Cinema Rd., Ahmedabad;
- free delivery within 5 km (T&C);
- since 2002;
- Instagram @amruticepops_ahmedabad;
- available in Ahmedabad, Vadodara and Surat (the Gujarat map).

Status key: **Gap** (missing), **Weak** (exists but could be better), **OK** (already good, keep as it is).

## Phase 1: Conversion

| Area | Status | Finding |
|---|---|---|
| WhatsApp CTA | OK / Weak | CTAs sit in the header, the hero, the Mixed Pack, the delivery section, the footer and a mobile bar. The story and the flavour explorer have none. There is no CTA after the last questions a visitor might have. |
| Price and quantity | Weak | "20 ice pops. 5 flavours. ₹100." is clear. The per-pop value (₹5) is never stated, and the mobile bar leaves out the 5 flavours. |
| Mobile ordering | OK / Weak | The sticky bar appears once the hero CTA scrolls away. It only offers WhatsApp; there is no tap-to-call. |
| FAQ | **Gap** | There is no FAQ. Visitors can't easily find answers on how to order, what's in the pack, ingredients, delivery area or storage. |
| Delivery terms | **Weak** | The heading says "Delivery in Ahmedabad", but the map says "Now available in Gujarat" (Ahmedabad, Vadodara, Surat). The site never says how ordering and delivery actually work, or what to do outside the free 5 km area. |

## Phase 2: Product discovery

| Area | Status | Finding |
|---|---|---|
| Flavour selection ↔ 3D | OK | The explorer, the 3D pops, the page tint and the story already share one flavour store. |
| Flavour navigation | Weak | The header nav has no direct path to a single flavour. The story rail dots are not links. A flavour's WhatsApp message doesn't name that flavour. |
| Section navigation | Weak | There is no active-section highlight in the header nav, and FAQ is not linked. |

## Phase 3: Brand trust

| Area | Status | Finding |
|---|---|---|
| Brand story | Gap | Only "since 2002" appears, in the footer. There is no short story section. We need the client's confirmed story (founder, where it started) before writing more than one line. |
| Instagram gallery | Gap | There is a link but no gallery. It needs real post images from the client. Embedding Instagram would add tracking scripts. |
| Testimonials | Gap, **blocked** | None are provided. Per the rules, none will be added until real, verified reviews are supplied. |
| Contact / business info | Weak | It is only in the footer. There are no business hours, and the payment methods are unknown: **ask the client**. |

## Phase 4: Technical quality

| Area | Status | Finding |
|---|---|---|
| Three.js performance | OK / Weak | It already has quality tiers, adaptive pixel ratio, instancing and a no-3D fallback. It needs a profile pass on a real mid-range phone. |
| Images | OK | Images are WebP, lazy-loaded, with sizes set. The pop textures are about 630 KB in total, loaded up front for the 3D. |
| SEO | Weak | Title, description and OG tags are good. There is no JSON-LD (LocalBusiness / Product / FAQPage), no canonical URL, and no `robots.txt` / sitemap. The domain is unknown. |
| Accessibility | OK / Weak | It has a skip link, a keyboard radio-group explorer, reduced motion and alt text. It needs a contrast and focus-order check on the new sections. |
| Analytics | Not configured | No analytics service is set up, so nothing is added until the client picks one. Plausible or Cloudflare Web Analytics would be privacy-friendly choices. |

## Information needed from the client
1. Payment methods (cash, UPI?).
2. Delivery hours, and whether Vadodara and Surat get home delivery or only retail.
3. The full delivery terms behind "T&C".
4. A short, confirmed brand story.
5. 6–9 real Instagram photos for a gallery.
6. Any real customer reviews, with permission.
7. The final domain name, for SEO.

## Phase log
- **Phase 1 (done 10 Dec 2026):** FAQ section, delivery steps and wider-area note, ₹5-per-pop value line, mobile bar with tap-to-call, and a FAQ link in the footer. See the README for the files changed.
- **Phase 2 (done 10 Dec 2026):**
  - The story rail is clickable.
  - `#flavour-<id>` deep links work.
  - Explorer orders name the flavour, and the explorer shows a Mixed Pack line.
  - The header highlights the current section and has a FAQ link.
- **Phase 4 (done 10 Dec 2026):** measured on desktop at the high tier, in a dev build.
  - **3D cost:**
    - hero / finale: 109 draw calls and about 369k triangles, including the shadow pass;
    - one story chapter: 31 calls and about 128k triangles;
    - explorer: 97 calls and about 300k triangles.
  - **Already efficient:**
    - the render loop stops when no 3D section is on screen or the tab is hidden;
    - bursts are hidden when inactive;
    - adaptive pixel ratio and quality tiers.
  - **JavaScript:** the main bundle is 270 KB. Three.js (617 KB, minified, not gzipped) loads on its own, only when 3D is used.
  - **Images:** all WebP or small JPG, and lazy-loaded below the fold. `public/images/pouch-texture.jpg` (141 KB) is unused, but I kept it per the do-not-delete rule.
  - **Accessibility audit:**
    - every image has alt text, no duplicate ids, a sensible heading order, `lang` is set;
    - fixed: the eyebrow contrast was 2.7:1 and is now AA, the new "In the Mixed Pack" line was 3.8:1 and is now navy, and the logo link has a name.
  - **SEO:** added JSON-LD (LocalBusiness, Product, FAQPage) and `robots.txt`.
  - **Analytics:** none configured, so none added. A privacy-friendly option (Plausible or Cloudflare Web Analytics) can be added once the client picks one.
  - **Still to do:** test on a real mid-range Android phone (frame rate), and run Lighthouse on the deployed site.

## Update 11 Dec 2026: prices removed, cinematic order

Prices are no longer shown anywhere (owner's choice), including the structured data. The page now reads welcome → meet the pops → the pack → five flavours → map → closing pack + order → FAQ. See the README for details.
