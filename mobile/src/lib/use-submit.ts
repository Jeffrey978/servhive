import { useRef, useState } from 'react';

import { useToast } from '@/components/toast';
import { errorMessage, useAction } from '@/lib/api';
import type { ActionResult } from '@/lib/types';

/**
 * Run a website action from a form or button. The website's own messages are
 * shown: its success text as a toast, its validation error under the form.
 *
 *   const { submit, pending, error } = useSubmit('client.requestQuote');
 *   submit({ providerId, title, ... }, () => router.back());
 */
export function useSubmit<T = unknown>(name: string) {
  const action = useAction<T>(name);
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  // `pending` only updates on the next render, so a fast double tap could send
  // the same booking or payment twice. This ref blocks it synchronously.
  const inFlight = useRef(false);

  async function submit(body: Record<string, unknown>, onOk?: (res: Extract<ActionResult<T>, { ok: true }>) => void) {
    if (inFlight.current) return { ok: false as const, error: 'Already sending…', duplicate: true as const };
    inFlight.current = true;
    setError(null);
    try {
      const res = await action.mutateAsync(body);
      if (res.ok) {
        if (res.message) toast(res.message);
        onOk?.(res);
      } else {
        setError(res.error);
      }
      return res;
    } catch (e) {
      setError(errorMessage(e));
      return { ok: false as const, error: errorMessage(e) };
    } finally {
      inFlight.current = false;
    }
  }

  return { submit, pending: action.isPending, error, setError };
}
