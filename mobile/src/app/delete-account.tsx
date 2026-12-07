import { useState } from 'react';

import { useSignOut } from '@/components/push-provider';
import { Button, Card, Field, Gap, Notice, Screen, T } from '@/components/ui';
import { useSubmit } from '@/lib/use-submit';
import { space } from '@/theme';

/**
 * Delete the signed-in account (Google Play requires this in the app; the
 * website has the same at /delete-account). The website does the deleting and
 * refuses while money is still held in escrow; its message is shown here.
 */
export default function DeleteAccount() {
  const signOut = useSignOut();
  const { submit, pending, error } = useSubmit('account.delete');
  const [confirm, setConfirm] = useState('');
  const ready = confirm.trim().toUpperCase() === 'DELETE';

  return (
    <Screen keyboard>
      <Gap size={space.lg}>
        <Card style={{ gap: space.sm }}>
          <T v="h3">This can't be undone</T>
          <T v="small" color="muted">
            Your name, contact details, photo, messages, saved artisans and addresses are deleted, and you're signed out. Artisans also lose their profile, services,
            work photos, ID documents and payout details.
          </T>
          <T v="small" color="muted">
            Payment records stay, without your name or contact details, so the other party's records remain correct. Jobs with money still in escrow must be
            finished first.
          </T>
        </Card>
        <Field label="Type DELETE to confirm" value={confirm} onChangeText={setConfirm} autoCapitalize="characters" autoCorrect={false} />
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Button
          title="Delete my account"
          kind="danger"
          icon="trash-outline"
          disabled={!ready}
          loading={pending}
          onPress={() => submit({ confirm: 'DELETE' }, () => signOut())}
        />
      </Gap>
    </Screen>
  );
}
