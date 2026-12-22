import parsePhoneNumber from 'libphonenumber-js/min';

/**
 * Turns what someone typed into E.164 (`+234…`). Numbers without a country code are Nigerian and
 * checked in full. Numbers from abroad only need a possible length, so a new range isn't refused.
 */
export function normalisePhone(input: string): string | null {
  const phone = parsePhoneNumber(input, 'NG');
  if (!phone) return null;
  const isGood = phone.countryCallingCode === '234' ? phone.isValid() : phone.isPossible();
  return isGood ? phone.number : null;
}

export function formatPhone(e164: string): string {
  const phone = parsePhoneNumber(e164);
  if (!phone) return e164;
  return phone.country === 'NG' ? phone.formatNational() : phone.formatInternational();
}

export const whatsappUrl = (e164: string) => `https://wa.me/${e164.replace(/\D/g, '')}`;
