export function toNationalColombianPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('57') ? digits.slice(2) : digits;
}

export function isValidColombianNationalPhone(value: string): boolean {
  return /^\d{10}$/.test(value);
}
