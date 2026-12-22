# Storage budget

**Hard rule: never pass Cloudflare's free 10 GB of R2 storage.** R2 bills for extra use instead of stopping, so the
app has to stop itself. Where this file and ADMIN.md or DATA.md disagree on uploads, this file wins.

## The budget

The free allowance covers the whole Cloudflare account, both buckets included.

| Share | Limit |
|---|---|
| Guest photos (`oo27-media`) | 7 GB, about 15,000 photos |
| The couple's own photos (`oo27-media`) | 1 GB |
| Preview bucket (`oo27-media-preview`) | 0.5 GB |
| Kept free as a safety margin | 1.5 GB |

GB means 1,000,000,000 bytes. Guest uploads can never use up the couple's share.

## Shrink photos before they upload

The browser does the work, so large originals never leave the phone. This also saves guests' data.

| | Couple's photos | Guest photos |
|---|---|---|
| Longest side | 2,560 px | 2,048 px |
| Format | WebP, quality 0.80. JPEG 0.80 where the browser can't write WebP | Same |
| Typical size | 0.7 MB | 0.45 MB |
| Largest file the server accepts | 2 MB (was 10 MB) | 1.5 MB (was 15 MB) |

- Apply the photo's rotation before resizing, and never enlarge a small photo.
- If the result is still over the limit, lower the quality in steps to 0.6, then reduce the size.
- Redrawing the photo removes its hidden data, including where it was taken. The server must check that it is gone.
- The server reads the file's real type, size and dimensions. It never trusts what the browser says.
- Videos aren't accepted.

Typical sizes come from a test in Chrome with `couple-green.jpg`: 137 KB per megapixel at WebP 0.80.

## Stop at the limit

- D1 holds one row per stored file (key, bytes, share, status), and a running total per share.
- Before writing to R2, reserve the bytes with a single conditional update that fails if the share would go over. Two
  uploads at once then can't both take the last space. Release the reservation if the upload fails.
- When a share is full, refuse the upload politely: "Our album is full. Please send this one to us on WhatsApp."
- A nightly job compares the totals with what is really in R2, corrects them, and removes files no row points to.
- The dashboard shows space used per share: amber at 70%, red at 90%.
- Guests can send up to 30 photos per device.

## Free up space

- Replacing or removing one of the couple's photos deletes the old file once the change is published and the Undo time has passed.
- A guest photo that is hidden for 30 days is deleted for good. The admin says so when hiding it.
- The admin can download guest photos in batches, then delete them.

## Serve small images

- Store one file per photo. Resized versions come from Cloudflare Images, which caches them and doesn't use R2 space.
- The free plan allows 5,000 different resizes a month. Past that it returns an error and never a bill, so `<Img>` falls
  back to the stored file.
- Use only three widths (480, 960 and 1,600 px), which allows about 1,600 photos a month. Guest galleries use only 480
  until a photo is opened.
- Cache `/media/*` for a year, so repeat views don't read from R2.

## Design images

Logos, flowers and textures ship with the site as static assets, so they don't use R2 at all. The build converts each to
AVIF and WebP at the sizes used, and CI fails if any single image is over 200 KB.

## When each part is built

| Phase | Part |
|---|---|
| 1 | Photo shrinking, byte tracking and limits, nightly job, dashboard meter, `<Img>` fallback |
| 2 | Design image conversion and the 200 KB check |
| 8 | Guest uploads, on the same upload code and limits |
