# Decisions

Choices made while building, newest phase last. Specs live in the other files in this folder.

## Phase 0: workspace and pipeline

| Decision | Why |
|---|---|
| Cloudflare's `cf` CLI 1.x with `cloudflare.config.ts`, and no Wrangler file | CLAUDE.md prefers `cf` when it is available, and it supports TanStack Start through the Vite plugin. |
| One Worker, `oo27-wedding`. Production uses `oo27-prod` and `oo27-media`; Worker Previews use `oo27-preview` and `oo27-media-preview` | Previews replace a second "preview environment" Worker. The switch is `isPreview` in `cloudflare.config.ts`. |
| Local D1 uses a made-up ID | `cf d1 migrations` finds databases by ID only. The ID exists on no Cloudflare account. |
| shadcn in monorepo mode, in `packages/ui`, Base UI, Nova style | shadcn supports TanStack Start monorepos, so the package stays. Base UI is shadcn’s default; we moved from Radix while only the button used it. |
| No Turborepo | pnpm's own workspace commands are enough for four packages. |
| TypeScript 6 | It is the version shadcn's current Start template uses. |
| Prerendered pages allow their inline scripts by hash; Worker responses use a nonce | Static files never run the Worker, so they can't have a fresh nonce. `vite/static-files.ts` writes the hashes at build time. |
| `style-src` allows `'unsafe-inline'` | React and the shadcn components set inline style attributes. Scripts never get it. |
| No CSP on the dev server | Vite injects inline scripts of its own. Every other security header is on. |
| The pre-push hook runs `pnpm check`, and CI adds browser tests and Lighthouse | The hook stays near 15 seconds, so nobody is tempted to skip it. |
| Each feature gets its own branch and pull request | Matches the portfolio repo. `main` needs a pull request and signed commits. |

### The JavaScript budget is 150 KB, not 120 KB

`/` already loads about 120 KB of gzipped JavaScript while the page does almost nothing: it is all React, TanStack
Router, Start and Query. The couple raised the limit to 150 KB. An end-to-end test enforces it, and the Lighthouse
targets stay the same.

## Phase 1: data layer and admin

| Decision | Why |
|---|---|
| Wishes and songs wait for approval before they show | The couple chose this. It can change later in the admin settings. |
| Storage split: 7 GB for guests, 1 GB for the couple, 30 photos per guest device, no videos | The couple agreed to it. See [STORAGE.md](STORAGE.md). |
| Content tables have `deletedAt` too, not only guest data | ADMIN.md asks for Undo on every delete. |
| Fixed choices, such as order status, are checked by zod and TypeScript, not by the database | SQLite can't change a check without rebuilding the table. |
| Production gets the seeded content but never sample guests | It would otherwise start empty. DATA.md only covers local and preview. |
| Forms use `useAppForm` from `packages/ui`, with ready-made fields | A field is one line, and labels, errors and number formatting work the same in every form. Required fields have an asterisk, so labels never say “optional”. |
| An aso-ebi order moves on only when it is fully paid, and Undo or Reopen puts it back | It stops fabric leaving before the money arrives. A typing mistake is corrected in “Paid so far”. |
| A package that has been ordered can be hidden, not deleted | Orders need its name and price. |
| The payment message has a `{balance}` token as well as `{total}` | Someone who has paid part should only be asked for the rest. |
| Nigerian phone numbers are checked in full, others only for a possible length | A strict check turned away valid-length numbers from abroad. |
| Sample guests use +44 7700 900000 to 900999 | Those numbers are reserved for fiction, so nobody real gets a message. |
| Banned words match whole words, and only flag wishes and songs | “ass” must not catch “class”. The couple still decides; only a matching nickname is hidden at once. |
| Merging songs counts each voter once, and approves the song if any of them was approved | Adding the totals would count someone who voted for both twice. |
| Moderation has a Rules tab, and no Guest photos tab yet | It keeps the approval setting and banned words one tap away. Guest uploads arrive in Phase 8. |
| Content is loaded in one request for the whole section | It is under a hundred short rows, and the overview counts the placeholders in all of them. |
| Photos are resized by the Images binding in the Worker, not `/cdn-cgi/image` | It works the same on the live site, on previews and locally, and the Worker can refuse a photo of a locked memory. |
| A file nothing points to is deleted by the nightly job, not when it is replaced | Undo and the published site may still need it. It goes a day later, and if the live site may show it, only once newer content is live. |
| The main photo is the `heroPhoto` setting | There is only one, so it doesn't need a table. The share image comes with Settings. |
| Every photo needs a description | Guests who can't see it hear the description instead. |
| The quiz can't drop below the number of questions one game asks | Hiding or deleting one is refused, so a game is never short. Questions per game can be 3 to 10. |
| Quiz scores read “4 right”, not “4 of 5” | The couple can change how many questions a game asks. The public score check in Phase 5 must use that number, not 5. |
| A prediction's options can't be removed once someone has voted or the answer is set | Votes and the answer point to an option by its place in the list. Rewording and adding are fine. |
| Prediction answers can be set early, but revealed only from the wedding morning | The published site and the public API must leave out an answer that isn't revealed, or guests could read it in the page. A reveal also closes voting on it. |
| Settings are cards that show the current values, and each opens its own form | You see everything at once, and saving one part can't change another. Only settings that really changed are saved and recorded. |
| The link picture is stored as a 1200×630 JPEG under 280 KB | WhatsApp skips big pictures, and not every app reads WebP. Upright photos are cut from the bottom, so faces stay. |
| Approval and banned words stay in Moderation, with a link from Settings | One place to change them. |
| The danger zone comes on its own branch | Exporting, purging and anonymising touch every table and can't be undone. |
| A setting that is null in `seed.json` has no row | A missing setting and an empty one mean the same. |
| `ACCESS_AUD` is in `cloudflare.config.ts`, not a secret | It shows up in the login address anyway, and a value in the config reaches every preview. Only `ADMIN_EMAILS` stays secret. |
| One Access application covers `/admin` on the live site and every preview | Previews share one database, so the same people may open them. |
| The seed file's "check Yoruba" and "confirm" notes are not stored | They are reminders for the couple. The admin shows them as help text. |
| The Vite build reads the content itself; there is no `content:pull` script, `snapshot.json` or `fallback.json` | Workers Builds runs only `cf deploy`, so a separate step would be skipped. |
| A build with a token fails when it can't read the content | Falling back to the design would replace the couple's edits on the live site. A failed build changes nothing. |
| The live site carries the date of its content, so no Cloudflare API token is needed | It tells the admin that a publish is live, which a build status can't. |
| Activity shows field names and values as the forms do, and leaves out columns it has no words for | Raw JSON means nothing to the couple. A new column needs a line in `packages/core/src/activity.ts` to show up. |
| Activity uses numbered pages, not a cursor | It is the same as every other list in the admin. |
| Phase 1 fixes only the contracts of the public API; each endpoint ships with its page | That is what `PLAN.md` asks for. An endpoint without a page would be open to the internet with nobody using it. |
| `live` sends the open memories in full, not only their numbers | A page built before a memory opened can't hold its words, and must not. |
| An impossible game score is refused, not clamped | Clamping would turn a forged 99 into a perfect score. |
| Votes can't be changed or taken back | The approved design locks them. |
| "People coming" leaves out guests who declined, but counts those not confirmed yet | They signed up to say they want to come. The public "going" count must use the same rule. |
| The dashboard's "ordered" money and units leave out cancelled orders | It must match the Aso-ebi summary. |
| Dashboard charts load after the numbers | The chart library is large, and only the dashboard needs it. |
| Guests can be anonymised only from the day after the wedding | Without phone numbers nobody can be messaged. The server refuses too, not only the button. |
| Anonymising deletes phone numbers, IP hashes, payment references and notes, and keeps names | Names belong with the wishes and the guest list, which the couple want to keep. Notes and references are free text, so they can hold anything. |
| It also empties the before and after of guest and order entries in the audit log | They hold copies of the same phone numbers. Who did what, and when, stays. |
| Device hashes of votes and scores stay | They come from a random ID, not from the person, and stop a second vote. |
| The export has every table but no photos | The photos can be too big for one download. An export is recorded in Activity, because it holds every phone number. |

## Phase 2: design system and public shell

| Decision | Why |
|---|---|
| `vite-imagetools` makes the AVIF and WebP copies from `design/assets` while building | There is one original of each picture and no hand-made copies. The build stops if a picture is over 200 KB. |
| The hero shows the photo from Content → Photos, and the green couple photo until there is one | One photo serves both shapes: an arch on phones and 16:9 on wider screens. |
| Phones show the full names as the heading, wider screens “Sayo & Kayode.” | The approved design has both. |
| The date and city are in the hero on phones too | Guests see when and where before they scroll. |
| The countdown has its own section on every screen, not a second one in the desktop hero | `DESIGN.md` lists it once, and one page needs only one. |
| `pnpm preview` compresses files like Cloudflare does | Lighthouse then measures what guests get: 20 KB of CSS, not 128 KB. The limits stay the same. |
| “View admin” shows to everyone, on every browser, but only on the front page | The couple asked for it. It gives no access: `/admin` still asks for a sign-in. |
| The music button waits until there is a song | A button that does nothing is worse than none. |
| Flowers and petals are behind the photo in the hero, except at its bottom corners | On a real phone they covered a face. Any photo can be uploaded, so nothing may lie over it. |
| A tile opens with one tap as well as by rubbing | Keyboards and screen readers can't rub, and many guests will just tap. |
| The calendar entry is for the whole day | The time isn't final. A wrong hour in a guest's calendar is worse than none. |
| “Use Google Calendar instead” is under “Add to calendar” | Android phones often only download the calendar file, and guests may not know how to open it. |
| “Formal invitation to follow” becomes “Our invitations are out” when they are marked as sent in Settings | No publish is needed. It links to `/invite`. |
| Before the page's code has loaded, the countdown shows dashes | The page is built once and read for days, so numbers in it would be wrong. |
| The number of people coming shows only above zero | “0 people are coming” is worse than nothing. |
| `pnpm db:migrate:local` also makes the tables for `pnpm preview` | The built site uses the production database’s ID, simulated on this machine. It stays without content, because the pages carry theirs. |
| The splash lasts 1.45 seconds and a tap anywhere skips it | `DESIGN.md` allows 1.5. The reference ran for over 4, which is long on a phone. |
| No splash for a link to a section, or in a browser that blocks storage | A guest sent to one part of the page wants that part. Without storage the splash would come back on every visit. |
| The secret message is asked for on the fourth tap and shown on the seventh | It isn’t in the page’s source, so it can’t be found by looking there. The dialog’s code isn’t loaded for everyone else. |
| `/invite` is the envelope, not the photo version | `DESIGN.md` describes the envelope and `PLAN.md` asks for it. The home page already opens with the photo. |
| The seal is a link to the card, and CSS opens the envelope | It works before the page’s code has loaded, and the phone’s back button closes it. |
| The card says “Save the date” until invitations are marked as sent, then “You’re invited” | One address to share, before and after. |
| No splash after the envelope | Two openings in a row are one too many. |
| Links show `share.jpg` until a link picture is uploaded in Settings | A link without a picture is easy to miss in a WhatsApp chat. The preview in Settings shows the same one. |
| Google gets the day of the wedding but not the time | The time isn’t final, as with the calendar entry. |
| The home screen icon is two rings, not the full OO27 logo | The names in the logo can’t be read at that size. |
| The footer leaves out “Invitation to follow” | “Save the date” already says it, and changes when the invitations are out. |
| `/api/live` can be reused for 30 seconds | A guest who moves between pages costs one database read, and nothing in it is that urgent. |

## Phase 3: story

| Decision | Why |
|---|---|
| A locked memory sends the page only its number and opening day | Anything more could be read in the page’s source. |
| A memory opens by itself on its day, without a publish | `/api/live` sends it. Moving an open memory to a later date does need a publish. |
| A memory’s photo opens large with a tap | The design shows it only 84 px wide. |
| An open memory without a photo shows a heart | Guests should not see an empty box or a file name. |
| Guests see only the steps for their own phone. Computers show both | One short list is easier to follow. |
| The story is a timeline up to tablets and a grid of cards from 1024 px | Three cards side by side are too narrow on a tablet. |
| The grid works out its rows from the number of milestones | They can be added and removed in the admin, and the design only covers six. |
| A milestone without a photo has painted flowers on wide screens and only its words on phones | The page looks finished before all photos are in. |
| “Our love story” is the heading on every screen, and titles have no added full stop | The design has two versions. Titles show as the couple type them. |
| The moments have arrow buttons for a mouse, and “Swipe through” only on touch screens | A mouse can’t swipe. |
| Moments are polaroids with captions on every screen, and run to the edge of the screen | `DESIGN.md` asks for polaroids. A card cut off at the edge shows there is more. |
| A moment without a photo shows painted flowers | Guests should not see an empty box or a file name. |

## Phase 4: be there

| Decision | Why |
|---|---|
| The sign-up form is on the page from the start, but its code loads only as the guest comes near it | The checks for phone numbers are heavy, and most of the page is above it. |
| Production refuses every form until `TURNSTILE_SECRET` and `HASH_SALT` are set | A missing key must not quietly switch the spam check off. |
| A guest’s browser remembers their answer, so “Change my answer” changes the same sign-up | Otherwise every change would count the guest twice. |
| Several people can sign up on one phone. It lists them, each with their own “Change” | Families share phones. The second guest would otherwise replace the first. |
| Signing up twice from two phones makes two sign-ups | Changing one by its phone number would let anyone change someone else’s. The guest list marks duplicates, to merge. |
| Guests see a range such as “200–249” coming, here and in the countdown. The exact number never leaves the server | The couple asked for it. The admin still shows the real count. |
| “We’ve saved 2 spots” leaves out the city | “Your spot for you coming from Elsewhere” reads badly. |
| The travel guide marks the routes of everyone signed up in the browser, and opens on the first tab with the latest guest’s route | A guest from abroad has no road route, so “By road” would show them nothing. |
| Switching the travel tabs loads its code as the guest comes near. All four tabs are in the page from the start | Base UI’s tabs would put the page over its 150 KB limit. |
| The browser skips every section after the hero while the page opens, until the guest’s first touch, key or scroll | Laying out the whole page at once cost the 100 in Lighthouse. Skipping them for longer made Safari jump by about 100 px. |
| Aso-ebi is charged at the published price, even when the admin has a newer one | It is the price the guest saw. |
| The stock is checked in the same statement that saves the order | Two guests ordering together could otherwise both get the last one. |
| Hiding a package stops orders at once, and guests see “Sold out” until the next publish | The page still shows it until then. |
| Guests can change an order until we record a payment or move it on. After that they message us | A change would no longer match the money or the fabric. |
| One phone can hold several orders | A family often needs the ladies’ and the men’s package. |
| Once the venue is shown, the travel guide names it and the Maps link opens it | One switch in Settings changes every place. |
| The squad is a row to swipe on phones, and shows everyone at once from tablets up | A short last row sits in the middle, so any number of people looks right. |
| Guests and the admin have their own stylesheets: `site.css` and `admin.css` | Guests downloaded the admin’s styles too, a third of the file. A test fails when a public page uses a file that `site.css` leaves out. |
| “₦” has a font file of its own, `packages/ui/src/fonts/inter-naira.woff2` | Showing prices loaded 85 KB of letters nobody saw. It is cut from Inter’s `latin-ext` file with `pyftsubset --unicodes=U+20A6 --flavor=woff2 --layout-features='*'`. |
| Phones get the hero photo at the width they show it, and at quality 34 | Ordinary phones now load 23 KB instead of 33 KB. A lighter photo shows about 0.3 s sooner in Lighthouse, which leaves room for GitHub’s slower machines. |
| “Remind me on the day” adds a calendar entry for that day, with a reminder at 08:00 | We can’t send guests messages by ourselves, and the time may still change. |
| On the day, an open page looks for the stream every minute until it starts | “The link appears right here” should be true without a refresh. |
| The guest photos card says when it opens. It has no button or QR code until uploads work in Phase 8 | A button that does nothing and a code that leads nowhere would confuse guests. |
| “Add to home screen” is only a card in “On the day” | It was also under the memory vault for a while. The couple found one place enough. |
| The steps for the home screen load their code as the guest comes near | Few guests open them, and the questions needed the room in the 150 KB. |
| Several questions can be open at once | Closing one while another opens would move the text under the guest’s finger. |
| Web addresses and Nigerian mobile numbers in an answer can be tapped | Answers are plain text in the admin, and “who do I call?” should be one tap. |
| Answers with [brackets] stay out of what search engines read | Google should not quote a time or a rule that is still to be confirmed. |
| Unsaved admin forms are kept on the device for 30 days, and only the fields that changed | Closing one by accident lost everything. An old draft can’t undo what someone else saved in another field. |
| Every content section has one switch, and every card its own eye button | The couple asked for it. Turning something off keeps it, and deleting is only for good. |
| While the memory vault is off, `/api/live` sends no memories | Turning it off should also stop the ones that open later. |
| The site is saved for offline from the guest’s first touch, key or scroll | Saving it while the page opens would slow it down. |
| Pages always come from the network first. After 4 seconds the saved copy opens | Guests should see the newest page, but not wait on a very slow connection. |
| Uploaded photos work offline once the guest has seen them. The main photo and the artwork are always saved | Saving every photo ahead would cost guests data. A phone keeps the last 60. |
| The service worker never touches `/admin`, forms or other sites | The admin must always be current and behind Cloudflare Access. |
| Every photo of us on the home page opens full screen in one viewer. Backgrounds and artwork don’t | The couple asked for it. One viewer behaves the same everywhere, and its code loads with the first tap. |
| The viewer reads the photos from the page itself | Nothing extra is sent to every guest, and the 150 KB has no room for it. |
| A new service worker waits until the site’s open tabs are closed | An open page keeps the files it was built with. |
| To take offline support away, publish a `/sw.js` that deletes its caches and unregisters itself. Don’t only delete the file | Phones that already have it would keep the old one for a while. |
| Phase 5 starts with planning tools: money, calculations, a board and notes. The games follow | The couple asked for them, and the spending has already started. The phase numbers stay, because other docs use them. |
| Everyone who can open the admin sees all the money | There is one kind of admin. Ask before adding a planner to it. |
| The Money page loads everything at once, and filters and adds up in the browser | A wedding has a few hundred expenses at most. The form can then say what an expense leaves in its budgets as you type. |
| Categories and who paid are fixed lists | Free text would split “Food” and “food” into two totals. The reference can say more, such as which aunt. |
| Only wedding expenses have a category | The couple asked for it: a gown is already under Bride. The categories are the parts of the Wedding budget, so nothing is counted in two places. |
| When more was paid than the price, the budget counts what was paid | The money is gone either way, and a budget must not look better than it is. |
| Money from aso-ebi shows beside the spending and never lowers it | It mostly pays for the fabric, so taking it off would hide what the wedding costs. |
| All budgets are in one form, and an empty box means no budget | Setting twenty one by one would be slow. ₦0 is a budget too: spend nothing here. |
| The site’s entry file doesn’t list the files each admin page needs | Guests download the entry, so every new admin page made the home page heavier. The page being opened is still preloaded from its HTML. |
| Saving budgets sends only the ones that changed | Two people can set different budgets at the same time. |
| A gift from the groom to the bride is a Groom expense, and the other way round | It comes out of the budget of whoever buys it. |
| Calculations have their own page beside Money | An item list needs the room, and a “what if” should not look like spending. |
| The items of a calculation are stored in its own row, as JSON | They are always read and saved together. |
| An expense keeps the estimate it started with, also when the calculation changes or is deleted | Otherwise a later edit would hide that something cost more than planned. |
| An extra or discount goes into the price of each expense made from a calculation | The expenses then add up to the total of the calculation, to within a few kobo. |
| Cards sort themselves inside a column: late first, then priority, then date | Nobody has to keep the order tidy, and what presses most is always on top. |
| Dragging uses the browser’s own drag and drop, with no library | The menu covers phones and the keyboard, so a library would only add weight. |
| “This week” is the next 7 days | On a Saturday, the rest of the calendar week would hide what is due on Monday. |
| A note made into a card is deleted | The card holds every word of it, and two copies would drift apart. |
| An expense or a calculation is on one card at most, and a card can hold many | The money of the columns then adds up without counting anything twice. |
| A calculation on a card shows its total but isn’t in “planned” | It counts once it becomes an expense, as on the Money page. |
| Deleting a card leaves its expenses and calculations where they are | The money is still owed. Undo puts them back on the card. |
| The games are not in the built page | They are different for every guest, and their code only loads when a guest comes near. The quiz answers can be read in the page’s source, which is fine for a game that is only for fun. |
| Every puzzle needs at least 8 swaps | The pieces start in one loop, so no piece is in its place and no round is easier. The server refuses fewer than 8 moves. |
| The memory match always uses the photo that comes with the site | Each part of it has a name, such as “The purse”, so someone who can’t see it can play too. An uploaded photo would have none. |
| The puzzle uses the uploaded puzzle photos, or the same photo until there is one | It works before the couple adds any. |
| Someone who plays often is on the leaderboard once | One fan would fill the top 10. The nickname and the phone together make a player, because families share a phone. |
| A finished game asks “Who played?”, with one tap for each name used on that phone | Several people play on one phone, and saving under the last name by itself would mix up their scores. It takes the place of the “Playing as” box above the games. |
| “Who’s more likely” and the predictions have a “Someone else’s turn” button | Several people share one phone, so each turn votes with a random ID of its own. Someone could use it to vote twice, but they are only for fun. |
| A second vote on a question is told what the first one was | A reply can get lost on a bad connection. The guest would be stuck on “You’ve already voted”. |
| A prediction shows only the guest’s own guess until the reveal | The design shows percentages straight away, but then people follow the crowd. After the reveal, everyone sees the answer and how others guessed. |
| Votes have a limit of their own, 60 a minute for each connection | Eight questions and three predictions in one go would reach the limit of 10 for forms. |
| The last question leads to every result on one list | In the design, “Next question” started again at a question already answered. |

## Open questions for the couple

Question 5 is answered above. The rest of the list is at the end of [PLAN.md](PLAN.md).
