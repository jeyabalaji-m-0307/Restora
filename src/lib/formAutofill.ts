import { useEffect, type RefObject } from 'react';

export interface CredentialFieldInput {
  ref?: RefObject<HTMLInputElement | null>;
  fallback: string;
}

/**
 * Reads credential field values directly from DOM input refs and FormData first,
 * falling back to controlled React state so browser saved-password autofill
 * submits reliably even when React synthetic onChange has not fired.
 */
export function readCredentialFieldsFromForm<K extends string>(
  form: HTMLFormElement | null | undefined,
  fields: Record<K, CredentialFieldInput>
): Record<K, string> {
  const formData = form && typeof FormData !== 'undefined' ? new FormData(form) : null;
  const result = {} as Record<K, string>;

  (Object.keys(fields) as K[]).forEach((key) => {
    const spec = fields[key];
    const refVal = spec.ref?.current?.value;
    if (typeof refVal === 'string' && refVal.length > 0) {
      result[key] = refVal;
      return;
    }

    const fdVal = formData?.get(key);
    if (typeof fdVal === 'string' && fdVal.length > 0) {
      result[key] = fdVal;
      return;
    }

    result[key] = spec.fallback;
  });

  return result;
}

export interface AutofillSyncBinding {
  ref: RefObject<HTMLInputElement | null>;
  currentValue: string;
  setValue: (val: string) => void;
}

/**
 * Synchronizes browser-injected autofill values shortly after mount so state
 * and UI affordances (validation hints, password toggles) match DOM inputs.
 */
export function useAutofillSync(bindings: AutofillSyncBinding[]): void {
  useEffect(() => {
    const syncAll = () => {
      bindings.forEach(({ ref, currentValue, setValue }) => {
        const domVal = ref.current?.value;
        if (typeof domVal === 'string' && domVal.length > 0 && domVal !== currentValue) {
          setValue(domVal);
        }
      });
    };

    const t1 = window.setTimeout(syncAll, 120);
    const t2 = window.setTimeout(syncAll, 500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // Run only on mount / initial render to capture initial browser password autofill
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
