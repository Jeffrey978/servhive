import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { DateChips } from '@/components/shared';
import { Button, Card, Empty, Field, Gap, Notice, QueryView, Screen, Select, T } from '@/components/ui';
import { useApi, useMeta } from '@/lib/api';
import { naira } from '@/lib/format';
import type { ArtisanProfile, Service } from '@/lib/types';
import { useSubmit } from '@/lib/use-submit';

/**
 * Book a fixed-price service straight into escrow (website: "Book" on a profile).
 * The name and price shown come from the website, never from the link, so a
 * stale or hand-edited link can't show one price and charge another.
 */
export default function BookService() {
  const { serviceId, slug } = useLocalSearchParams<{ serviceId: string; slug?: string }>();
  const q = useApi<ArtisanProfile>(['artisan', slug ?? ''], `/artisans/${encodeURIComponent(slug ?? '')}`, { enabled: !!slug });

  if (!slug)
    return (
      <Screen>
        <Unavailable />
      </Screen>
    );
  return (
    <Screen keyboard>
      <QueryView query={q}>
        {(d) => {
          const service = d.provider.services.find((s) => s.id === serviceId);
          if (!d.canHire || !service || service.priceType !== 'FIXED') return <Unavailable />;
          return <BookForm service={service} provider={d.provider.businessName} defaultArea={d.defaultArea} />;
        }}
      </QueryView>
    </Screen>
  );
}

function Unavailable() {
  return <Empty icon="alert-circle-outline" title="This service isn't available" body="It may have changed or been removed. Go back to the artisan's profile to see what they offer now." />;
}

function BookForm({ service, provider, defaultArea }: { service: Service; provider: string; defaultArea: string }) {
  const meta = useMeta();
  const { submit, pending, error } = useSubmit('client.bookService');
  const [area, setArea] = useState(defaultArea);
  const [address, setAddress] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');

  return (
    <>
      <Card>
        <T v="label">{provider}</T>
        <T v="h3">{service.name}</T>
        <T v="h2">{naira(service.price)}</T>
        <T v="small" color="muted">
          Paid into escrow now. Released to the artisan only after you confirm the job is done.
        </T>
      </Card>
      <Select label="Area" value={area} onChange={setArea} options={(meta.data?.areas ?? []).map((a) => ({ value: a, label: a }))} />
      <Field label="Address" value={address} onChangeText={setAddress} placeholder="House number, street, landmark" autoComplete="street-address" />
      <Gap size={6}>
        <T v="small">When</T>
        <DateChips value={scheduledFor} onChange={setScheduledFor} />
      </Gap>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <Button
        title={`Book and pay ${naira(service.price)}`}
        loading={pending}
        onPress={() =>
          submit({ serviceId: service.id, area, address, scheduledFor }, () => {
            router.dismissAll();
            router.push({ pathname: '/client/jobs', params: { tab: 'jobs' } });
          })
        }
      />
    </>
  );
}
