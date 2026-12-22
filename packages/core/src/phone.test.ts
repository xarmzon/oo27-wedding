import { describe, expect, it } from 'vitest';
import { formatPhone, normalisePhone, whatsappUrl } from './phone.ts';

describe('normalisePhone', () => {
  it.each([
    ['0803 123 4567', '+2348031234567'],
    ['+234 803 123 4567', '+2348031234567'],
    ['2348031234567', '+2348031234567'],
    ['+44 7700 900123', '+447700900123'],
  ])('reads %s', (input, expected) => {
    expect(normalisePhone(input)).toBe(expected);
  });

  it.each(['', '12345', 'call me', '0803 123 456', '+44 7700 90'])('refuses "%s"', (input) => {
    expect(normalisePhone(input)).toBeNull();
  });
});

it('shows Nigerian numbers in local form and others in full', () => {
  expect(formatPhone('+2348031234567')).toBe('0803 123 4567');
  expect(formatPhone('+447700900123')).toBe('+44 7700 900123');
});

it('builds a WhatsApp link', () => {
  expect(whatsappUrl('+2348031234567')).toBe('https://wa.me/2348031234567');
});
