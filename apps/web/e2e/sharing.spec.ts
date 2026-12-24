import { expect, type Page, test } from '@playwright/test';

const site = 'https://oobecomingadelolas.com.ng';
const content = (page: Page, selector: string) =>
  page.locator(`head ${selector}`).getAttribute(selector.startsWith('link') ? 'href' : 'content');

test('each page has its own address, and a picture for shared links', async ({ page }) => {
  for (const path of ['/', '/invite']) {
    await page.goto(path);
    expect(await content(page, 'link[rel=canonical]')).toBe(`${site}${path}`);
    expect(await content(page, 'meta[property="og:url"]')).toBe(`${site}${path}`);
    expect(await content(page, 'meta[property="og:image"]')).toMatch(/^https:\/\/.+\.jpg$/);
    expect(await content(page, 'meta[property="og:image:alt"]')).toBeTruthy();
    expect(await content(page, 'meta[name=description]')).toBeTruthy();
  }
});

test('Google can read the wedding as an event', async ({ page }) => {
  await page.goto('/');
  const blocks = page.locator('script[type="application/ld+json"]');
  await expect(blocks).toHaveCount(1);
  const data = JSON.parse((await blocks.textContent()) ?? '');
  const event = data['@graph'].find((item: { '@type': string }) => item['@type'] === 'Event');
  expect(event).toMatchObject({
    name: 'Sayo & Kayode’s wedding',
    startDate: '2027-06-26',
    location: { address: { addressLocality: 'Akure', addressRegion: 'Ondo State' } },
  });
});

test('search engines find the two public pages and nothing else', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /admin');
  expect(robots).toContain(`Sitemap: ${site}/sitemap.xml`);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const pages = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, address]) => address);
  expect(pages.sort()).toEqual([`${site}/`, `${site}/invite`]);
});

test('the pictures for links and home screens are there, at the size we say', async ({ page }) => {
  await page.goto('/');
  const icon = await content(page, 'link[rel=apple-touch-icon]');
  const address = await content(page, 'link[rel=manifest]');
  const manifest = await (await page.request.get(address ?? '')).json();
  const pictures: [string, string][] = [
    ['/share.jpg', '1200x630'],
    [icon ?? '', '180x180'],
    ...manifest.icons.map(({ src, sizes }: { src: string; sizes: string }) => [src, sizes]),
  ];
  for (const [path, size] of pictures) {
    const actual = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, path);
    expect(actual, path).toBe(size);
  }
});
