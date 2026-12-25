import { describe, expect, it } from 'vitest';
import { weddingStructuredData } from './structured-data.ts';

const wedding = {
  bride: { full: 'Oluwasayofunmi', short: 'Sayo' },
  groom: { full: 'Oluwakayode', short: 'Kayode' },
  isoDay: '2027-06-26',
  city: 'Akure, Ondo State',
  venue: null,
  hashtag: '#OO',
  description: 'Save the date!',
  pictureUrl: 'https://example.com/share.jpg',
  url: 'https://example.com/',
  faq: [] as { question: string; answer: string }[],
};
const place = (changes: Partial<Parameters<typeof weddingStructuredData>[0]> = {}) =>
  weddingStructuredData({ ...wedding, ...changes })['@graph'].find(
    (item) => item['@type'] === 'Event',
  )?.location;

describe('weddingStructuredData', () => {
  it('names the city while the venue is not public', () => {
    expect(place()).toEqual({
      '@type': 'Place',
      name: 'Akure, Ondo State',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Akure',
        addressRegion: 'Ondo State',
        addressCountry: 'NG',
      },
    });
  });

  it('names the venue once there is one, and copes with a city alone', () => {
    const { name, address } = place({ venue: 'The Hall', city: 'Akure' }) ?? {};
    expect(name).toBe('The Hall');
    expect(address).not.toHaveProperty('addressRegion');
  });

  it('gives search engines only the answers that are final', () => {
    const questions = (faq: (typeof wedding)['faq']) =>
      JSON.stringify(weddingStructuredData({ ...wedding, faq })['@graph']);
    const ready = { question: 'What should I wear?', answer: 'Plum.' };
    const open = { question: 'What time?', answer: 'At [10:00 AM].' };
    expect(questions([ready, open])).toContain('"name":"What should I wear?"');
    expect(questions([ready, open])).not.toContain('What time?');
    expect(questions([open])).not.toContain('FAQPage');
  });
});
