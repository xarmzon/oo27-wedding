# Admin (Phase 1 spec)

The couple (and maybe a planner) run everything from `/admin`: they see who's coming, chase aso-ebi payments, approve wishes, edit every piece of site copy and photos, and publish.
Users: 2–4 people, mostly **on phones**. It must feel like a well-made iOS app: fast, obvious, forgiving.

## Access

- A Cloudflare Access self-hosted application on `[domain]/admin*`. Policy: allow emails in a list. Login with a one-time PIN by email (no passwords to manage).
- Inside the app, `requireAdmin` verifies the JWT on **every** admin server function (see DATA.md). If the check fails, show a 403 page that links to `/cdn-cgi/access/logout`.
- Admin routes are **not prerendered**. Render them on the client (`ssr: false` / SPA mode for the `admin` route tree; check the current Start API). Add `noindex, nofollow` and exclude them from the sitemap.
- Local dev: when `import.meta.env.DEV` and `DEV_ADMIN_EMAIL` are set, skip JWT verification and use that email. Add a unit test proving the bypass can't be on in a prod build.

## Shell and layout (shadcn)

- `SidebarProvider` + `Sidebar` (collapsible to icons on desktop, `Sheet` on mobile). The header holds a page title, a **Publish** button with an unpublished-changes badge, and a user menu (email, logout).
- On mobile, also a bottom tab bar with Dashboard, Guests, Aso-ebi, Moderation and More (opens the sidebar sheet).
- Use the site palette (DESIGN.md), lighter: ivory background, white cards, plum primary, onion-pink accents, champagne for highlights. Light theme by default, dark theme optional.
- Use `Sonner` for every mutation result. Every destructive action gets an `AlertDialog`. Every delete is soft-delete with an **Undo** toast.
- Data tables: TanStack Table + shadcn `Table` from `md` up. Below `md`, render the same rows as stacked `Card`s with the 2–3 key fields and a row action `DropdownMenu`. Filters go in a `Sheet` on mobile and inline on desktop. Keep filter, sort and page state in the URL (search params validated with zod).
- A form in a drawer keeps what was typed when it closes by accident, also after a reload. `DrawerForm` asks each form for a `draft` name. Cancel drops the draft, with Undo.
- Loading uses `Skeleton`s, not spinners. Empty states have a one-line explanation and a primary action.

## Sections

### 1. Dashboard `/admin`
- KPI cards: **People coming** (Σ party size), **Sign-ups**, **WhatsApp opt-ins**, **Aso-ebi** (orders · units · ₦ reserved · ₦ paid), **Needs review** (pending wishes, songs, uploads), **Game plays**, **Days to go** (Africa/Lagos).
- Charts (shadcn `Chart`): sign-ups per day (last 60 days), people by "coming from" city, aso-ebi units by package and status.
- Recent activity feed (latest 15 sign-ups, orders and wishes, mixed, with relative time).
- Quick actions: Publish site, Copy WhatsApp numbers (opted-in), Export guests CSV, Export orders CSV.
- Memory vault strip: 6 tiles with lock/unlock state and unlock dates. A tile turns amber when the next unlock is under 7 days away and its photo is missing.

### 2. Guests `/admin/guests`
- Columns: name, party size, coming from, phone (tap opens a WhatsApp chat), opt-in, status, signed up.
- Filters: city, status, opt-in, search (name or phone). Sort by date, name or party.
- Row actions: edit (Drawer form), set status, add note, delete.
- Flag likely duplicates (same phone, or same name and city) with a badge and offer **Merge**: keep one, sum nothing, keep the newest details.
- Bulk: select rows → set status / export / copy numbers.
- Totals bar: rows shown, people shown.

### 3. Aso-ebi `/admin/aso-ebi`
Tabs:
- **Orders:** name, package, qty, total, paid, status, date. Show the status pipeline as a `ToggleGroup` filter (`reserved → paid → ready → collected`, plus `cancelled`). Row actions:
  - **Record payment**: amount (₦ in, kobo stored), reference, date. Status moves to `paid` when the amount reaches the total.
  - Mark ready, mark collected, cancel.
  - **Message on WhatsApp**: opens `wa.me` with a prefilled message built from a template (name, package, qty, total, bank details, deadline). The template is editable in Settings.
- **Packages:** CRUD for name, description, price (₦), up to 2 swatch colours (colour picker plus hex), yards per unit (optional), stock limit (optional), active. Reorder with up/down buttons. Deactivating hides a package from the site after the next publish.
- **Summary:** per package, the units by status, ₦ reserved and ₦ paid, total yards to buy (units × yardsPerUnit), and outstanding balance. Shows the order deadline with a countdown.

### Money `/admin/money` (Phase 5)
Only for the admin. Nothing here is in the snapshot or the public API, and a test proves it.
- **Overview:** planned, paid, still to pay and what came in from aso-ebi. The whole budget, what is due next with a Pay button, money by month, and totals by groom, bride and wedding, by category and by who paid.
- **Expenses:** name, whose it is (groom, bride or wedding), a category for wedding expenses only, quantity × price each, pay-by date, vendor and phone, bought or not, note. While someone types a price, the form says what it leaves in each budget. Search, filter, sort and CSV export.
- **Payments:** any number for one expense, each with an amount, a date, who paid and a reference. "Paid", "Part paid", "Overdue" and the balance come from them.
- In the expense form, “Whose is it?” and Category show the chosen one’s budget and what is planned from it so far. A box that isn’t obvious, and every budget, has an “i” button that explains it, with a tap, a hover or a key.
- **Budgets:** one for the whole wedding, one each for groom, bride and wedding, and one for each category of the wedding’s own expenses, all set in one form, with a running total for each group. The bar is amber from 90% planned and red when it is over, and the words say the same.

### Calculations `/admin/calculations` (Phase 5)
Only for the admin, like Money. Working something out never counts as spending.
- **A calculation:** name, whose it is and its category (each shows its budget), items with a quantity × price each, an extra or a discount in percent, and a note. The total, the price for each guest and what it leaves in the budgets follow while someone types.
- **For each guest:** an item can be multiplied by the number of guests. The number is typed, or left empty to follow the sign-ups.
- **Compare:** any two side by side, item by item, with what the cheaper one saves. “Copy to compare” makes the second option from the first. Either one can be added to the expenses from there.
- **Add to expenses:** all as one expense, one for each item, or only one item. Nothing is added twice. The expense then shows how far its price is over or under the estimate.

### Board and notes `/admin/board` (Phase 5)
Only for the admin, like Money.
- **Board:** cards in five columns: To do, In progress, Blocked, In review and Done. A card has a title, details, whose it is, who does it, a due date, a priority and a checklist.
- **Moving a card:** drag it with a mouse, or use “Move to” in its menu, on a phone or with the keyboard. Every move has Undo. Moving to Blocked asks what it is waiting for, and closing that question leaves the card where it was.
- Late cards come first in a column, then by priority and by date. In Done, the last one finished is first.
- Tapping a card opens it, with its steps to tick. The open card, the filters and the column a phone shows are in the address.
- **Notes:** free text, with the first line as its heading. Pin, search, and “Make it a card”, which takes the place of the note.
- The dashboard lists the cards that are overdue or due in the next 7 days.
- **Money on a card:** “Add expense” in a card’s menu opens the expense form with its name, whose it is and its date filled in. An open card also takes a new calculation, or one of either that exists already. It shows what is planned, paid and still to pay, and each expense there has the same menu as on the Money page, with “Take off this card” added. What a card’s calculation becomes stays on the card.
- The Money and Calculations pages say which card something is on, and an expense’s menu opens it.
- Moving a card to Done with something still to pay asks first. In the card’s own form, the Column box says how much is left.
- **Analysis:** what is paid of what is planned in each column, with what waits in Blocked, estimates against real prices, and money by month.

### 4. Moderation `/admin/moderation`
Tabs with counts: **Wishes** · **Songs** · **Leaderboard** · **Guest photos** (hidden until uploads open).
- Wishes: message, name and time cards. Approve / hide, single or bulk. Flagged items (banned terms) sort first with a badge.
- Songs: title, artist, suggested by, votes. Approve, hide, edit (fix spelling), merge duplicates (adds the votes together).
- Leaderboard: per game, top 50. Hide an entry or ban a nickname (adds it to `banned_terms`).
- Guest photos: grid of thumbnails. Approve / hide, bulk download as a zip (stream from R2).
- Settings shortcut: wishes/songs moderation mode (pre-approve vs post-moderate) and the banned-terms list.

### 5. Content `/admin/content/*`
One sub-page per block, with a switch that turns the whole section off. Each is a list with reorder (up, down, to the top, to the bottom), an eye button that hides one card, and an edit Drawer or Dialog. Every image field uses the same **ImageField**: drop or pick a file, preview, required alt text, replace or remove. It uploads through `media.upload`.
- **Story**: 6 milestones (eyebrow, title, text, photo) plus the quote line.
- **Memory vault**: 6 fixed slots (title, text, photo, unlock date and time). Includes a "Preview as of [date]" toggle showing what guests see on that date.
- **Moments**: photos and captions.
- **Squad**: role, name, one-liner, photo, visible.
- **FAQ**: question, answer, visible.
- **Travel**: 4 tabs (label, tip), items (icon, title, meta, text, linked "coming from" city).
- **Colours of the day**: role, colour name, 1–2 hex swatches.
- **Love-note jar**: notes (visible). Help text reminds them to check Yoruba diacritics.
- **Photos checklist**: every named photo from DESIGN.md with its upload status (✓ / missing), so they can see what's left at a glance.

Show a "Placeholder" badge on any text that still contains `[` … `]`.

### 6. Games `/admin/games`
- **Quiz:** pool list. Each question has 2–4 options with one correct (radio) and feedback text. Validation: at least `perGame` active questions. Setting: questions per game (default 5).
- **Photo puzzle:** 3 image slots (portrait, faces near the top).
- **Who's more likely:** questions with live vote split bars. Reset votes per question.
- **Predictions:** questions and options, live counts. **Set answer** and **Reveal** (reveal only after the wedding date, with a confirm dialog).

### 7. Settings `/admin/settings`
Grouped forms, each saved independently with its own zod schema:
- **Wedding:** date and time, city, venue (+ "show venue on site"), invitation released.
- **On the day:** live-stream URL and opening time, guest uploads opening time.
- **Gifts:** account name, bank, number, "show on site".
- **Sign-ups:** going-count offset, max party size, "coming from" options.
- **Aso-ebi:** order deadline, WhatsApp payment message template (with `{name}` `{package}` `{qty}` `{total}` `{deadline}` `{bank}` tokens and a live preview).
- **Sharing and SEO:** share text, page title, meta description, OG image (1200×630 upload, with a preview of how the WhatsApp link card looks).
- **Secret message.**
- **Moderation:** modes and banned terms.
- **Admins:** read-only list from `ADMIN_EMAILS`, with a note that changes happen in Cloudflare Access.
- **Danger zone:** export all data (JSON), purge sample data, anonymise guest data (post-wedding). Each needs typed confirmation.

### 8. Publish `/admin/publish`
- "Unpublished changes" list (audit rows since the last publish, grouped by entity).
- **Publish now** → `publish.publish`. Then show "Started at 14:02. It usually takes about 2 minutes" and a link to the site. The page notices by itself when the new content is live, or says so after 10 minutes without it.
- History table from `publish_log`.

### 9. Activity `/admin/activity`
The audit log: who, what, when, with a before/after diff in a Drawer. Filter by entity and person.

## Acceptance criteria for Phase 1

- [x] Access + `requireAdmin` work on the deployed preview. An unauthenticated or non-listed email gets 403 on every admin server function (covered by tests).
- [x] The seed script loads all of `seed.json`, plus ~40 sample sign-ups, ~15 orders across statuses, ~10 wishes (2 flagged), songs, votes and scores. All are marked `isSample` so they can be purged.
- [x] Every section above works end-to-end against local D1 and R2, and on the preview deployment.
- [x] CSV exports open correctly in Excel and Google Sheets (UTF-8 BOM, ISO dates, ₦ as numbers).
- [x] Every admin write creates an audit row. Publish triggers the deploy hook and logs it. The snapshot endpoint returns published content and rejects a missing or wrong token.
- [x] Usable one-handed at 375 px: no horizontal scroll, all actions reachable, forms in Drawers with sticky Save.
- [x] Lighthouse Accessibility = 100 and Best Practices = 100 on `/admin` (Performance isn't gated here, but keep admin code out of the public bundle: check the build output).
- [x] Playwright covers: sign-up edit and status change, record payment → paid, approve a wish, edit an FAQ → publish, upload a memory photo.
