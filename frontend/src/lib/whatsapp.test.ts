import { describe, expect, it } from 'vitest';
import { buildWhatsAppLink, isValidWhatsAppPhone } from './whatsapp';

describe('WhatsApp click-to-chat links', () => {
  it('adds Colombia country code and encodes the prefilled message', () => {
    expect(buildWhatsAppLink('300 123 4567', 'Hola María, vence hoy.')).toBe(
      'https://wa.me/573001234567?text=Hola%20Mar%C3%ADa%2C%20vence%20hoy.',
    );
  });

  it('accepts a Colombian number that already includes the country code', () => {
    expect(buildWhatsAppLink('+57 300 123 4567', 'Hola')).toBe('https://wa.me/573001234567?text=Hola');
  });

  it('rejects invalid numbers and blank messages', () => {
    expect(buildWhatsAppLink('+34612345678', 'Hola')).toBeNull();
    expect(buildWhatsAppLink('3001234567', '  ')).toBeNull();
    expect(isValidWhatsAppPhone('+57 300 123 4567')).toBe(true);
    expect(isValidWhatsAppPhone('300123')).toBe(false);
  });
});
