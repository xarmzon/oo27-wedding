import type { BudgetScope } from '@oo27/core/expenses';

export const budgetHints: Record<BudgetScope, string> = {
  total: 'The most you want to spend on everything together. Every expense counts towards it.',
  side_groom:
    'Everything marked “Groom”: his agbada, suits, shoes, locs, his gift to the bride and so on.',
  side_bride:
    'Everything marked “Bride”: her gown, make-up, gele, hair, nails, her gift to the groom and so on.',
  side_wedding: 'Everything you share: the hall, food, music and all the categories below.',
  category_venue: 'The hall or grounds, with any deposit, cleaning, power and security.',
  category_food: 'The caterer, cooking, small chops, the cake and the people who serve.',
  category_drinks: 'Water, soft drinks, wine, cocktails and ice.',
  category_decoration: 'Flowers, lights, the stage, table settings, chairs and canopies.',
  category_rings: 'Engagement and wedding rings, with sizing and engraving.',
  category_photos: 'Photographer, video, drone, albums, prints and the live stream.',
  category_music: 'The band, DJ, MC, talking drummers and sound.',
  category_traditional: 'The engagement, the items on the list, the alaga and family gifts.',
  category_church: 'Church fees, the officiant, the choir and the offering.',
  category_court: 'The registry or court wedding, the licence, certificates and any lawyer.',
  category_invitations: 'Cards, programmes, banners and other printing.',
  category_souvenirs: 'Gifts for guests and the bags they go in.',
  category_transport: 'Cars for the day, buses for guests, fuel and flights.',
  category_stay: 'Hotels and short lets for you, your families and the wedding party.',
  category_honeymoon: 'The trip after the wedding: flights, hotels, visas and spending money.',
  category_other: 'Anything that fits nowhere else, and some money for surprises.',
};
