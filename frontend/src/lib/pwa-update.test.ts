import { describe, expect, it } from 'vitest';
import { canApplyPwaUpdate, hasUnsavedFormChanges } from './pwa-update';

describe('PWA update safety', () => {
  it('blocks an update while a form value differs from its initial value', () => {
    expect(
      hasUnsavedFormChanges([
        { type: 'text', value: 'Nuevo texto', defaultValue: 'Texto original', disabled: false },
      ]),
    ).toBe(true);
  });

  it('allows unchanged and disabled controls', () => {
    expect(
      hasUnsavedFormChanges([
        { type: 'text', value: 'Guardado', defaultValue: 'Guardado', disabled: false },
        { type: 'checkbox', value: '', defaultValue: '', checked: true, defaultChecked: false, disabled: true },
      ]),
    ).toBe(false);
  });

  it('detects checkbox changes but ignores search filters', () => {
    expect(
      hasUnsavedFormChanges([
        { type: 'checkbox', value: '', defaultValue: '', checked: true, defaultChecked: false, disabled: false },
      ]),
    ).toBe(true);
    expect(
      hasUnsavedFormChanges([{ type: 'search', value: 'mensaje', defaultValue: '', disabled: false }]),
    ).toBe(false);
  });

  it('waits for mutations and unsaved form changes before applying an update', () => {
    expect(canApplyPwaUpdate(1, false)).toBe(false);
    expect(canApplyPwaUpdate(0, true)).toBe(false);
    expect(canApplyPwaUpdate(0, false)).toBe(true);
  });
});
