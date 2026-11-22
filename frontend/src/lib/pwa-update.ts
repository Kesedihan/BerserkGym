export interface FormControlSnapshot {
  type: string;
  value: string;
  defaultValue: string;
  disabled: boolean;
  checked?: boolean;
  defaultChecked?: boolean;
}

export function hasUnsavedFormChanges(controls: readonly FormControlSnapshot[]): boolean {
  return controls.some((control) => {
    if (control.disabled || ['button', 'submit', 'reset', 'hidden', 'file', 'search'].includes(control.type)) return false;
    if (control.type === 'checkbox' || control.type === 'radio') {
      return control.checked !== control.defaultChecked;
    }
    return control.value !== control.defaultValue;
  });
}

export function canApplyPwaUpdate(activeMutations: number, hasUnsavedChanges: boolean): boolean {
  return activeMutations === 0 && !hasUnsavedChanges;
}
