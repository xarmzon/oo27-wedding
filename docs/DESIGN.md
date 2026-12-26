# Design

The approved design is the Design canvas "O & O wedding site" (claude.ai artifact PKF9tAWbNVPVf7qgjLXSC7).
`design/screens/*.jpg` are captures of every board. `design/reference/*.dc.html` hold the exact markup, copy, inline styles and behaviour.
The reference files use a template syntax (`{{value}}`, `<sc-for>`, `<sc-if>`, a `DCLogic` class). Read them as a spec. **Rebuild them with shadcn + Tailwind; don't port the code.**

Direction: Apple-style system design (SF Pro / Inter, generous spacing, large bold headings with tight tracking, rounded cards, soft shadows, segmented controls), dressed as a wedding with watercolour flowers, spirals and a paper texture, in the couple's palette.

## Tokens

| Token | Hex | Use |
|---|---|---|
| `plum` | `#4A1A33` | primary, dark sections, buttons |
| `plum-2` | `#8A3D63` | eyebrows, links, secondary text accents |
| `onion` | `#D9A3BE` | accent, chips, Sayo |
| `onion-50` | `#F3E3EA` | tints, tab tracks, placeholders |
| `blush` | `#F8EEE9` | alternate section background |
| `champagne` | `#D8BE93` | gold highlights, Kayode, numbers on plum |
| `ivory` | `#FFFBF5` | page background |
| `ink` | `#2A1220` | body text |
| `muted` | `#6E5462` | secondary text (check AA contrast on every background) |
| `subtle` | `#8F7A85` | captions only (≥ 14 px) |
| `danger` | `#A3324F` | errors |

Map these to shadcn CSS variables (`--primary` = plum, `--accent` = onion, `--background` = ivory, and so on) in `packages/ui` so admin and public share them.

**Type:** `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter Variable", system-ui, sans-serif`. Self-host Inter Variable (latin subset, woff2, `font-display: swap`, metric-matched fallback via `size-adjust` so there's no CLS). Preload it only if it's used above the fold.

| Style | Spec |
|---|---|
| Eyebrow | 13 px, 600, tracking 0.2em, uppercase, `plum-2` |
| H2 | 48 px desktop / 30 px mobile, 700, tracking −0.03em, line-height 1.1 |
| Body | 15–19 px, line-height 1.5 |

**Radii:** cards 24, inputs 14, chips and pills 999. **Shadow:** `0 12px 30px rgba(74,26,51,.10)`.

## Assets (`design/assets`)

| File | Use |
|---|---|
| `oo27-gold.png`, `oo27-plum.png` | the OO27 name-rings logo (the zeros are the logo). Convert to SVG if a clean trace is possible, else AVIF/WebP at 1×/2× |
| `bouquet-watercolour.webp` | the couple's painted flower corner (rotate and flip for other corners) |
| `paper-tile.jpg` | repeating paper texture for the page background (`background-size: 450px`) |
| `spiral-pink.svg` | slow-spinning spiral behind sections and on card backs |
| `divider-gold.svg`, `divider-light.svg` | flower dividers above section titles |
| `couple-green.jpg` | current couple photo: mobile hero arch, Save-the-date background, invite, puzzle (for now) |

Optimise every raster at build (AVIF + WebP, `srcset`, explicit `width`/`height`). Admin-uploaded photos are served from R2 through Cloudflare Images (`/cdn-cgi/image/width=…,format=auto/…`) via one `<Img>` component.

## Photos still to come (names used by admin and seed)

`hero-wide.jpg` (16:9) · `story-1-first-hello.jpg` … `story-6-forever.jpg` · `moment-01.jpg` … `moment-06.jpg` (4:5) · `memory-1.jpg` … `memory-6.jpg` · `squad-1.jpg` … `squad-8.jpg` (4:5) · `puzzle-1.jpg` … `puzzle-3.jpg` (portrait, faces near the top) · OG image 1200×630.

## Page structure (one continuous public page, plus `/invite`)

Canvas boards were split only because of canvas height limits. On the site, `/` is one long page in this order (anchor ids in brackets):

1. **Splash:** OO27 gold logo blooms in on plum, names, "26 · 06 · 2027", Skip button. First visit only (remembered in localStorage), CSS-only, under 1.5 s, skipped with reduced motion. It must not delay LCP: the hero renders underneath.
2. **Hero** `#top`: couple photo (arch on mobile, wide on desktop), "Save the date for the wedding of", names, scroll cue, falling petals, parallax bouquets, a music toggle (audio loads only on first tap).
3. **Marquee:** "Sayo & Kayode ✦ 26 June 2027 ✦ Akure ✦ #OOBecomingAdelolas27".
4. **Our day** `#date`: rub-to-reveal tiles (Day / Month / Year).
5. **Save the date** `#save-the-date`: photo background, SAVE THE DATE lockup, calendar with a pulsing heart on 26, Add to Calendar (.ics), "Formal invitation to follow".
6. **Countdown** `#countdown`: days/hours/minutes/seconds cards + a "We're X% of the way to forever" bar (from site launch, 15 Dec 2026, to the wedding).
7. **Memory vault** `#memories`: 6 tiles, unlocking 15 Dec then the 26th of each month to May.
8. **Our love story** `#story`: timeline on mobile, bento on desktop, plus the quote card.
9. **Moments** `#moments`: polaroid carousel with captions.
10. **Will you be there?** `#rsvp`: sign-up with a live going count.
11. **Getting to Akure** `#travel`: 4 tabs. The route from the visitor's selected city is highlighted. Maps link.
12. **Aso-ebi** `#aso-ebi`: packages, quantity, ₦ total, reserve.
13. **Meet the squad** `#squad`.
14. **On the day** `#on-the-day`: live stream, guest photos (QR), add to home screen.
15. **FAQ** `#faq`: native `<details>` accordion.
16. **Play with us** `#play`: quiz (5 random from 15, shuffled options), 3×3 photo puzzle (rotates 3 images), memory match (12 cards), leaderboard (Quiz / Puzzle / Memory tabs). A nickname dialog appears on the first score, and after that each game asks who played, because people share a phone.
17. **Who's more likely to…** `#likely`: vote, then split bars.
18. **Predictions** `#predictions`.
19. **Love-note jar** `#notes`.
20. **Colours of the day** `#colours`.
21. **Song requests** `#songs`.
22. **Photo booth** `#booth`: selfie → 1080×1350 framed JPEG (plum frame, bouquets, logo band, hashtag, date). Share with `navigator.share` files, falling back to download. The photo never leaves the device.
23. **Gifts** `#gifts`: shown only if `bank.visible`. Copy button.
24. **Wishes** `#wishes`: iMessage-style bubbles, hashtag copy chip, form.
25. **Share** `#share`: WhatsApp share and Copy link.
26. **Footer:** the OO27 logo is a secret trigger (7 taps → secret dialog), "Designed and built by the groom."

`/invite` is the WhatsApp entry point: a lavender-pink envelope with the OO27 wax seal and a pulsing gold ring. Tapping it opens the card → `/`. There's also a photo-invite variant (see `Intro.dc.html`). Pick one at build time with a setting.

Celebrations (sign-up, order, quiz finish, puzzle solved, secret) fire a short heart burst.

## Motion rules (keep Lighthouse at 100)

- CSS only, animating `transform`/`opacity` (use the individual `translate`/`scale`/`rotate` properties). No JS animation libraries on the public bundle.
- Scroll reveals use `animation-timeline: view()` inside `@supports`. Elsewhere content is simply visible: no IntersectionObserver fallback needed.
- Everything stops under `prefers-reduced-motion: reduce` (petals hidden, loops off).
- Limit simultaneous loops on mobile: petals ≤ 12, one spinning spiral per viewport, pause off-screen loops with `content-visibility: auto` sections.
- The animation set from the reference: rise-in, shine sweep on primary buttons, countdown tick, tile nudge, timeline draw, flower bloom, parallax drift, petals, sway, slow spin, heart pulse, marquee, pop, heart burst.

## Interactions to keep exactly

- Quiz: 5 random of 15, options shuffled, feedback after each answer, score dots.
- Puzzle: tap two tiles to swap. The gap closes when solved. Count moves.
- Memory match: 6 pairs, timer starts on the first flip, lock during the mismatch delay.
- Votes: one per question for each person, and several people can take turns on one phone. “Who’s more likely” shows the results after voting, and a prediction after its reveal.
- Sign-up: name is required. If WhatsApp updates are on, a valid phone is required. Party size 1–6. On success, show "See you in Akure, {first name}!" + Add to my calendar + Change my answer.
- Aso-ebi: selecting a package updates the total. Name and phone are required. On success, show "Reserved, {first name}!" with the summary.
- Live stream: hidden until `liveStreamOpensAt`, then "Watch now". Before that, "Remind me on the day".
- Guest photos: the button reads "Opens on 26 June" until `guestUploadsOpenAt`.
