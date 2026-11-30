'use client';

import { useEffect, useState } from 'react';
import { Check, ChevronDown, Plus, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/details';
import { Notice } from '@/components/ui/feedback';
import { useUnsaved } from '@/components/ui/unsaved';
import { type Metadata, type Title, type TitleChange } from '@/data/contracts';
import { useAction, useResource, useStudio } from '@/data/workspace';

const genres = ['Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama', 'Fantasy', 'Horror',
  'Independent', 'Mystery', 'Romance', 'Science Fiction', 'Thriller'];

function TagField({ label, values, choices, onChange }: {
  label: string; values: string[]; choices?: string[]; onChange: (values: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const matches = query.trim() ? choices?.filter((item) => item.toLowerCase().includes(query.toLowerCase()) && !values.includes(item)) ?? [] : [];
  function add(value: string) {
    const trimmed = value.trim();
    if (trimmed && !values.includes(trimmed)) onChange([...values, trimmed]);
    setQuery('');
  }
  return <div className="field"><label htmlFor={`tag-${label}`}>{label}</label>
    <div className="tag-entry"><input id={`tag-${label}`} value={query} maxLength={120} placeholder={`Add ${label.toLowerCase()}`}
      onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add(query); } }} />
      <Button variant="secondary" className="icon-button" aria-label={`Add ${label.toLowerCase()}`} onClick={() => add(query)}><Plus size={17} /></Button>
    </div>
    {!!matches?.length && <div className="tag-list">{matches.slice(0, 6).map((item) =>
      <button key={item} type="button" className="tag" onClick={() => add(item)}><Plus size={13} />{item}</button>)}</div>}
    {!!values.length && <div className="tag-list">{values.map((item) =>
      <button key={item} type="button" className="tag tag-selected" onClick={() => onChange(values.filter((value) => value !== item))}
        aria-label={`Remove ${item}`}>{item}<X size={13} /></button>)}</div>}
  </div>;
}

function Membership({ selected, setSelected }: { selected: string[]; setSelected: (ids: string[]) => void }) {
  const { data, loading, error } = useResource('series', {});
  const [query, setQuery] = useState('');
  const groups = data ?? [];
  return <div className="field">
    <span>Series membership</span>
    <details className="multi-picker">
      <summary>{selected.length ? `${selected.length} selected` : 'Select series'}<ChevronDown size={16} /></summary>
      <div className="picker-content">
        <input type="search" placeholder="Find a series" aria-label="Find a series" value={query} onChange={(event) => setQuery(event.target.value)} />
        {loading && <small>Loading series…</small>}
        <Notice>{error}</Notice>
        {groups.filter((group) => group.name.toLowerCase().includes(query.toLowerCase())).map((group) => <label key={group.id}>
          <input type="checkbox" checked={selected.includes(group.id)}
            onChange={(event) => setSelected(event.target.checked ? [...selected, group.id] : selected.filter((id) => id !== group.id))} />
          {group.name}
        </label>)}
        {!loading && !groups.length && <small>Create a group in Series to add this title.</small>}
      </div>
    </details>
    {!!selected.length && <div className="tag-list">{groups.filter((group) => selected.includes(group.id)).map((group) =>
      <button type="button" className="tag tag-selected" key={group.id} onClick={() => setSelected(selected.filter((id) => id !== group.id))}
        aria-label={`Remove from ${group.name}`}>{group.name}<X size={13} /></button>)}</div>}
  </div>;
}

export function DetailsForm({ title, changed, onDirty }: { title: Title; changed: () => Promise<void>; onDirty: (value: boolean) => void }) {
  const { request, notify } = useStudio();
  const action = useAction();
  const [name, setName] = useState(title.name);
  const [metadata, setMetadata] = useState<Metadata>(title.metadata);
  const [selected, setSelected] = useState(title.seriesIds);
  const [baseline, setBaseline] = useState(JSON.stringify([title.name, title.metadata, title.seriesIds]));
  const current = JSON.stringify([name, metadata, selected]);
  const dirty = baseline !== current;
  useUnsaved(dirty);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  function update<K extends keyof Metadata>(key: K, value: Metadata[K]) {
    setMetadata((previous) => ({ ...previous, [key]: value }));
  }
  function save(event: React.FormEvent) {
    event.preventDefault();
    void action.run(async () => {
      const fields: TitleChange = { name: name.trim() };
      const keys = ['synopsis', 'genres', 'year', 'runtime', 'language', 'rating', 'director', 'cast', 'advisory', 'credits'] as const;
      for (const key of keys) {
        if (Object.hasOwn(metadata, key)) Object.assign(fields, { [key]: metadata[key] === '' ? null : metadata[key] ?? null });
      }
      await request('saveTitle', { id: title.id, fields });
      if (JSON.stringify(selected) !== JSON.stringify(title.seriesIds)) {
        await request('setTitleSeries', { id: title.id, seriesIds: selected });
      }
      setBaseline(current);
      notify('Title details saved.');
      await changed();
    });
  }
  return <form className="panel form-panel" onSubmit={save}>
    <div className="section-heading"><h2>Title details</h2><p>Manage the information viewers see in ReelTone Stream.</p></div>
    <div className="editor-columns">
      <div className="field-stack">
        <Field label="Title name"><input value={name} required maxLength={200} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Slug"><input value={title.slug} readOnly /></Field>
        <Field label="Synopsis"><textarea rows={5} maxLength={5000} value={metadata.synopsis ?? ''} onChange={(event) => update('synopsis', event.target.value)} /></Field>
        <TagField label="Genres" choices={genres} values={metadata.genres ?? []} onChange={(value) => update('genres', value)} />
        <div className="field-grid">
          <Field label="Release year"><input type="number" min={1870} max={2200} value={metadata.year ?? ''} onChange={(event) => update('year', event.target.value ? event.target.valueAsNumber : undefined)} /></Field>
          <Field label="Original language"><input maxLength={60} value={metadata.language ?? ''} onChange={(event) => update('language', event.target.value)} /></Field>
          <Field label="Content rating"><input maxLength={40} value={metadata.rating ?? ''} onChange={(event) => update('rating', event.target.value)} /></Field>
          {title.kind !== 'series' && <Field label="Runtime (minutes)"><input type="number" min={1} max={1440} value={metadata.runtime ?? ''} onChange={(event) => update('runtime', event.target.value ? event.target.valueAsNumber : undefined)} /></Field>}
        </div>
      </div>
      <div className="field-stack">
        <Field label="Director"><input maxLength={300} value={metadata.director ?? ''} onChange={(event) => update('director', event.target.value)} /></Field>
        <TagField label="Cast" values={metadata.cast ?? []} onChange={(value) => update('cast', value)} />
        <Membership selected={selected} setSelected={setSelected} />
        <Field label="Content advisory"><textarea rows={3} maxLength={1000} value={metadata.advisory ?? ''} onChange={(event) => update('advisory', event.target.value)} /></Field>
        <Field label="Additional credits"><textarea rows={3} maxLength={1000} value={metadata.credits ?? ''} onChange={(event) => update('credits', event.target.value)} /></Field>
      </div>
    </div>
    <Notice>{action.error}</Notice>
    <div className="form-actions"><span className="save-indicator">{!dirty && <Check size={16} />}{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
      <Button type="submit" disabled={!dirty || action.pending}><Save size={16} />{action.pending ? 'Saving…' : 'Save changes'}</Button></div>
  </form>;
}
