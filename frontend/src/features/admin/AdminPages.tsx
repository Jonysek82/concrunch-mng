import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteEvent, getEventsAdmin } from '@/api/events';
import {
  createTag,
  deleteTag,
  deleteMerchant,
  deletePerformer,
  getMerchantsAdmin,
  getPerformersAdmin,
  getTags,
  updateTag,
} from '@/api/catalog';
import { deleteNews, getNewsAdmin } from '@/api/news';
import { TagChip } from '@/components/ui/TagChip';
import { TagFilter } from '@/components/ui/TagFilter';
import { filterByTags, tagsOf, uniqueTags } from '@/lib/tags';
import type { ApiTag } from '@/types/api';
import { AdminListPage } from './AdminListPage';

const tagCell = (item: { tagIds?: (ApiTag | null)[] }) => {
  const tags = tagsOf(item);
  return tags.length ? (
    <span className="flex flex-wrap gap-1">
      {tags.map((t) => (
        <TagChip key={t._id} tag={t} />
      ))}
    </span>
  ) : (
    '—'
  );
};

export function AdminProgramPage() {
  const queryClient = useQueryClient();
  const events = useQuery({ queryKey: ['events-admin'], queryFn: getEventsAdmin });
  const remove = useMutation({
    mutationFn: deleteEvent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events-admin'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const all = events.data ?? [];
  const rows = filterByTags(all, selectedTags).map((e) => ({
    id: e._id,
    editTo: `/admin/program/${e._id}`,
    cells: [
      `${e.day.slice(0, 10)} ${e.startTime}–${e.endTime}`,
      e.title,
      e.location,
      e.performerIds.map((p) => p.name).join(', ') || '—',
      tagCell(e),
    ],
  }));

  return (
    <AdminListPage
      title="Program"
      addLabel="Přidat akci"
      addTo="/admin/program/novy"
      columns={['Čas', 'Název', 'Místo', 'Účinkující', 'Tagy']}
      filter={<TagFilter tags={uniqueTags(all)} value={selectedTags} onChange={setSelectedTags} />}
      rows={rows}
      isLoading={events.isLoading}
      error={events.error?.message || remove.error?.message}
      onDelete={(id) => remove.mutate(id)}
      deletingId={remove.isPending ? (remove.variables ?? null) : null}
    />
  );
}

export function AdminPerformersPage() {
  const queryClient = useQueryClient();
  const performers = useQuery({ queryKey: ['performers-admin'], queryFn: getPerformersAdmin });
  const remove = useMutation({
    mutationFn: deletePerformer,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['performers-admin'] }),
  });

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const all = performers.data ?? [];
  const rows = filterByTags(all, selectedTags).map((p) => ({
    id: p._id,
    editTo: `/admin/ucinkujici/${p._id}`,
    cells: [p.name, p.bio, p.published ? 'Ano' : 'Ne', tagCell(p)],
  }));

  return (
    <AdminListPage
      title="Účinkující"
      addLabel="Přidat účinkujícího"
      addTo="/admin/ucinkujici/novy"
      columns={['Jméno', 'Popis', 'Zveřejněno', 'Tagy']}
      filter={<TagFilter tags={uniqueTags(all)} value={selectedTags} onChange={setSelectedTags} />}
      rows={rows}
      isLoading={performers.isLoading}
      error={performers.error?.message || remove.error?.message}
      onDelete={(id) => remove.mutate(id)}
      deletingId={remove.isPending ? (remove.variables ?? null) : null}
    />
  );
}

export function AdminMerchantsPage() {
  const queryClient = useQueryClient();
  const merchants = useQuery({ queryKey: ['merchants'], queryFn: getMerchantsAdmin });
  const remove = useMutation({
    mutationFn: deleteMerchant,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['merchants'] }),
  });

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const all = merchants.data ?? [];
  const rows = filterByTags(all, selectedTags).map((m) => ({
    id: m._id,
    editTo: `/admin/mista/${m._id}`,
    cells: [m.name, m.description, m.website || '—', m.published ? 'Ano' : 'Ne', tagCell(m)],
  }));

  return (
    <AdminListPage
      title="Místa a prodejci"
      addLabel="Přidat místo / vendora"
      addTo="/admin/mista/novy"
      columns={['Název', 'Popis', 'Web', 'Zveřejněno', 'Tagy']}
      filter={<TagFilter tags={uniqueTags(all)} value={selectedTags} onChange={setSelectedTags} />}
      rows={rows}
      isLoading={merchants.isLoading}
      error={merchants.error?.message || remove.error?.message}
      onDelete={(id) => remove.mutate(id)}
      deletingId={remove.isPending ? (remove.variables ?? null) : null}
    />
  );
}
export function AdminTagsPage() {
  const queryClient = useQueryClient();
  const tags = useQuery({ queryKey: ['tags'], queryFn: getTags });
  const [name, setName] = useState('');
  const [type, setType] = useState('general');
  const [color, setColor] = useState('#8b5cf6');
  const [editingId, setEditingId] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (values: { name: string; type: string; color: string }) =>
      editingId ? updateTag(editingId, values) : createTag(values),
    onSuccess: () => {
      setName('');
      setType('general');
      setColor('#8b5cf6');
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['tags'] });
    },
  });
  const remove = useMutation({
    mutationFn: deleteTag,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tags'] }),
  });

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Tagy</h1>
      <form
        className="mb-6 flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate({ name, type, color });
        }}
      >
        <label className="text-sm">
          Název
          <input className="ml-2 rounded-lg border border-border px-2 py-1" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="text-sm">
          Typ
          <select className="ml-2 rounded-lg border border-border px-2 py-1" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="general">Obecný</option>
            <option value="event">Akce</option>
            <option value="performer">Účinkující</option>
            <option value="merchant">Místo / vendor</option>
          </select>
        </label>
        <label className="text-sm">
          Barva
          <input className="ml-2 h-9 w-16" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
        <button className="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent" type="submit">
          {editingId ? 'Uložit' : 'Vytvořit'}
        </button>
      </form>
      {save.error && <p className="mb-3 text-sm text-red-400">{save.error.message}</p>}
      {remove.error && <p className="mb-3 text-sm text-red-400">{remove.error.message}</p>}
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-border"><th className="px-4 py-3">Název</th><th className="px-4 py-3">Typ</th><th className="px-4 py-3">Barva</th><th className="px-4 py-3 text-right">Akce</th></tr></thead>
          <tbody>
            {(tags.data ?? []).map((tag) => (
              <tr key={tag._id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">{tag.name}</td>
                <td className="px-4 py-3">{tag.type}</td>
                <td className="px-4 py-3"><TagChip tag={tag} /></td>
                <td className="px-4 py-3 text-right">
                  <button className="mr-3 text-accent hover:underline" type="button" onClick={() => { setEditingId(tag._id); setName(tag.name); setType(tag.type); setColor(tag.color); }}>Upravit</button>
                  <button className="text-red-400 hover:underline" type="button" onClick={() => window.confirm('Opravdu chcete tag smazat?') && remove.mutate(tag._id)}>Smazat</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminNewsPage() {
  const queryClient = useQueryClient();
  const news = useQuery({ queryKey: ['news-admin'], queryFn: getNewsAdmin });
  const remove = useMutation({
    mutationFn: deleteNews,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['news-admin'] });
      queryClient.invalidateQueries({ queryKey: ['news'] });
    },
  });

  const rows = (news.data ?? []).map((n) => ({
    id: n._id,
    editTo: `/admin/novinky/${n._id}`,
    cells: [
      n.title,
      n.status === 'published'
        ? n.publishedAt
          ? new Date(n.publishedAt).toLocaleDateString('cs-CZ')
          : 'Publikováno'
        : 'Koncept',
    ],
  }));

  return (
    <AdminListPage
      title="Novinky"
      addLabel="Přidat novinku"
      addTo="/admin/novinky/novy"
      columns={['Nadpis', 'Publikováno']}
      rows={rows}
      isLoading={news.isLoading}
      error={news.error?.message || remove.error?.message}
      onDelete={(id) => remove.mutate(id)}
      deletingId={remove.isPending ? (remove.variables ?? null) : null}
    />
  );
}