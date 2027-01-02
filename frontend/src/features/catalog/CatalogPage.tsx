import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMerchants, getPerformers } from '@/api/catalog';
import { PageTitle } from '@/components/ui/PageTitle';
import { PillTabs } from '@/components/ui/PillTabs';
import { TagFilter } from '@/components/ui/TagFilter';
import { filterByTags, uniqueTags } from '@/lib/tags';
import { MerchantCard } from './MerchantCard';
import { PerformerCard } from './PerformerCard';
import type { ApiMerchant, ApiPerformer } from '@/types/api';

type Tab = 'performers' | 'venues';

const tabs: { id: Tab; label: string }[] = [
  { id: 'performers', label: 'Účinkující' },
  { id: 'venues', label: 'Vendoři' },
];

export function CatalogPage() {
  const [tab, setTab] = useState<Tab>('performers');
  // Vybrané tagy zvlášť pro každou záložku, ať se filtr nepřenáší mezi účinkujícími a merchanty.
  const [selected, setSelected] = useState<Record<Tab, string[]>>({ performers: [], venues: [] });

  const performers = useQuery({ queryKey: ['performers'], queryFn: getPerformers });
  const merchants = useQuery({ queryKey: ['merchants-public'], queryFn: getMerchants });

  const active = tab === 'performers' ? performers : merchants;
  const items = useMemo<(ApiPerformer | ApiMerchant)[]>(() =>
    tab === 'performers'
      ? performers.data ?? []
      : merchants.data ?? [],
  [tab, performers.data, merchants.data]);
  const tagOptions = useMemo(() => uniqueTags(items), [items]);
  const visible = filterByTags(items, selected[tab]);

  return (
    <>
      <PageTitle>Katalog</PageTitle>
      <PillTabs fill items={tabs} value={tab} onChange={setTab} />

      <div className="mt-3">
        <TagFilter
          tags={tagOptions}
          value={selected[tab]}
          onChange={(v) => setSelected((s) => ({ ...s, [tab]: v }))}
        />
      </div>

      {active.isLoading && <p className="mt-4 text-sm text-muted">Načítání…</p>}
      {active.error && <p className="mt-4 text-sm text-red-400">Katalog se nepodařilo načíst.</p>}
      {!active.isLoading && !active.error && visible.length === 0 && (
        <p className="mt-4 text-sm text-muted">
          {selected[tab].length > 0 ? 'Filtru neodpovídá žádná položka.' : 'Zatím tu nic není.'}
        </p>
      )}

      <ul className="mt-4 flex flex-col gap-3">
        {tab === 'performers'
          ? (performers.data ? filterByTags(performers.data, selected.performers) : []).map((p) => (
              <li key={p._id}>
                <PerformerCard performer={p} />
              </li>
            ))
          : (merchants.data ? filterByTags(merchants.data, selected.venues) : []).map((m) => (
              <li key={m._id}>
                <MerchantCard merchant={m} />
              </li>
            ))}
      </ul>
    </>
  );
}
