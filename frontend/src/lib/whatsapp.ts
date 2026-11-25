export function isValidWhatsAppPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return /^\d{10}$/.test(digits) || /^57\d{10}$/.test(digits);
}

export function buildWhatsAppLink(phone: string, message: string): string | null {
  const digits = phone.replace(/\D/g, '');
  const international = digits.length === 10 ? `57${digits}` : digits;
  if (!isValidWhatsAppPhone(phone) || !/^57\d{10}$/.test(international) || !message.trim()) return null;
  return `https://wa.me/${international}?text=${encodeURIComponent(message)}`;
}
