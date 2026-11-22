import { describe, expect, it } from 'vitest';
import { isValidColombianNationalPhone, toNationalColombianPhoneInput } from './colombian-phone';

describe('Colombian registration phone', () => {
  it('accepts ten national digits and adds the country code separately in the backend', () => {
    expect(isValidColombianNationalPhone(toNationalColombianPhoneInput('314 874 7008'))).toBe(true);
  });

  it('removes a pasted +57 country code without changing the national number', () => {
    expect(toNationalColombianPhoneInput('+57 314 874 7008')).toBe('3148747008');
  });

  it('keeps invalid digit counts invalid instead of truncating them', () => {
    const phone = toNationalColombianPhoneInput('31487470080');
    expect(phone).toBe('31487470080');
    expect(isValidColombianNationalPhone(phone)).toBe(false);
  });
});
