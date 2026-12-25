import { expect, it } from 'vitest';
import { linkParts } from './links.ts';

const links = (text: string) => linkParts(text).flatMap(({ href }) => href ?? []);

it('leaves text without links in one piece', () => {
  const text = 'Book early: 26 June 2027, about ₦45,000 for 2 nights.';
  expect(linkParts(text)).toEqual([{ text }]);
});

it('keeps every word around a link, without its full stop', () => {
  const text = 'Rooms: https://example.com/akure?a=1. Or call.';
  const parts = linkParts(text);
  expect(parts.map((part) => part.text).join('')).toBe(text);
  expect(links(text)).toEqual(['https://example.com/akure?a=1']);
  expect(links('(see https://example.com/a)')).toEqual(['https://example.com/a']);
});

it.each([
  ['0803 000 0000', 'tel:08030000000'],
  ['+234 803 000 0000', 'tel:+2348030000000'],
  ['0803-000-0000', 'tel:08030000000'],
])('turns %s into a call', (text, href) => {
  expect(links(`Aunty Bola, ${text}.`)).toEqual([href]);
});

it('never links an account number or an address that isn’t secure', () => {
  expect(links('GT Bank 0129906048, 080300000001 or http://example.com')).toEqual([]);
  expect(links('javascript:alert(1)')).toEqual([]);
});
