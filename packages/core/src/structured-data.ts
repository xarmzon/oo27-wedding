type Wedding = {
  bride: { full: string; short: string };
  groom: { full: string; short: string };
  isoDay: string;
  /** Such as `Akure, Ondo State`. */
  city: string;
  venue: string | null;
  hashtag: string;
  description: string;
  pictureUrl: string;
  url: string;
  faq: { question: string; answer: string }[];
};

/** What Google reads to show the wedding as an event. It has only the day, because the time isn't final. */
export function weddingStructuredData(wedding: Wedding) {
  const { bride, groom, isoDay, city, venue, hashtag, description, pictureUrl, url, faq } = wedding;
  // Search engines shouldn't quote an answer we still have to confirm.
  const answered = faq.filter(({ question, answer }) => !/\[.*\]/s.test(question + answer));
  const [town, state] = city.split(',').map((part) => part.trim());
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: `${bride.short} & ${groom.short}`,
        alternateName: hashtag,
        url,
        inLanguage: 'en-GB',
      },
      {
        '@type': 'Event',
        name: `${bride.short} & ${groom.short}’s wedding`,
        description,
        url,
        image: [pictureUrl],
        startDate: isoDay,
        endDate: isoDay,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: venue ?? city,
          address: {
            '@type': 'PostalAddress',
            addressLocality: town,
            ...(state && { addressRegion: state }),
            addressCountry: 'NG',
          },
        },
        organizer: [bride, groom].map(({ full }) => ({ '@type': 'Person', name: full, url })),
      },
      ...(answered.length > 0
        ? [
            {
              '@type': 'FAQPage',
              url: `${url}#faq`,
              inLanguage: 'en-GB',
              mainEntity: answered.map(({ question, answer }) => ({
                '@type': 'Question',
                name: question,
                acceptedAnswer: { '@type': 'Answer', text: answer },
              })),
            },
          ]
        : []),
    ],
  };
}
