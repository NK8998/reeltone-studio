'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Plus, Save, Search, X } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Status, Thumbnail } from '@/components/ui/details';
import { Empty, LoadFailure, Loading, Notice } from '@/components/ui/feedback';
import { Breadcrumbs, PageHeading } from '@/components/ui/heading';
import { useUnsaved } from '@/components/ui/unsaved';
import { kindLabel, slugify, type Series, type Title } from '@/data/contracts';
import { useAction, useResource, useStudio } from '@/data/workspace';

export function CreateSeries() {
  const { mode, request, notify } = useStudio();
  const router = useRouter();
  const action = useAction();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState<string>();
  const [description, setDescription] = useState('');
  return <>
    <Breadcrumbs items={[{ label: 'Series', href: `/${mode}/series` }, { label: 'Create series' }]} />
    <PageHeading title="Create series" description="Group related movies and television shows." />
    <form className="panel form-panel narrow-panel" onSubmit={(event) => {
      event.preventDefault();
      void action.run(async () => {
        const group = await request('createSeries', { name: name.trim(), slug: (slug ?? slugify(name)).trim(), description });
        notify('Series created.');
        router.push(`/${mode}/series/${group.id}`);
      });
    }}>
      <div className="field-grid">
        <Field label="Series name"><input required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Slug"><input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} value={slug ?? slugify(name)}
          onChange={(event) => setSlug(event.target.value)} /></Field>
      </div>
      <Field label="Description"><textarea rows={4} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
      <Notice>{action.error}</Notice>
      <div className="form-actions"><ButtonLink variant="secondary" href={`/${mode}/series`}>Cancel</ButtonLink>
        <Button type="submit" disabled={action.pending}><Plus size={16} />{action.pending ? 'Creating…' : 'Create series'}</Button></div>
    </form>
  </>;
}

export function SeriesEditor({ id }: { id: string }) {
  const group = useResource('seriesDetail', { id });
  const titles = useResource('titles', {});
  if (group.loading || titles.loading) return <Loading label="Loading series" />;
  if (!group.data || !titles.data) return <LoadFailure message={group.error || titles.error || 'Series is unavailable.'}
    retry={() => { void group.refresh(); void titles.refresh(); }} />;
  return <SeriesForm series={group.data} titles={titles.data} changed={group.refresh} />;
}

function SeriesForm({ series, titles, changed }: { series: Series; titles: Title[]; changed: () => Promise<void> }) {
  const { mode, request, notify } = useStudio();
  const saveDetails = useAction();
  const saveOrder = useAction();
  const initial = { name: series.name, description: series.description, artwork: series.artwork ?? '' };
  const [fields, setFields] = useState(initial);
  const [detailsBaseline, setDetailsBaseline] = useState(JSON.stringify(initial));
  const [members, setMembers] = useState(series.titleIds ?? []);
  const [orderBaseline, setOrderBaseline] = useState(JSON.stringify(series.titleIds ?? []));
  const [picker, setPicker] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [drag, setDrag] = useState<string>();
  const detailDirty = JSON.stringify(fields) !== detailsBaseline;
  const orderDirty = JSON.stringify(members) !== orderBaseline;
  useUnsaved(detailDirty || orderDirty);
  const index = new Map(titles.map((title) => [title.id, title]));
  const choices = titles.filter((title) => `${title.name} ${title.slug}`.toLowerCase().includes(query.trim().toLowerCase()));
  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= members.length) return;
    const next = [...members];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setMembers(next);
  }
  return <>
    <Breadcrumbs items={[{ label: 'Series', href: `/${mode}/series` }, { label: series.name }]} />
    <PageHeading title={series.name} image={<Thumbnail className="heading-thumbnail" src={fields.artwork} />}
      description={`${members.length} ${members.length === 1 ? 'title' : 'titles'}`} />
    <div className="page-stack">
      <form className="panel form-panel" onSubmit={(event) => {
        event.preventDefault();
        void saveDetails.run(async () => {
          await request('saveSeries', { id: series.id, fields: { ...fields, artwork: fields.artwork.trim() || null } });
          setDetailsBaseline(JSON.stringify(fields));
          notify('Series details saved.');
          await changed();
        });
      }}>
        <div className="section-heading"><h2>Series details</h2></div>
        <div className="field-grid">
          <Field label="Series name"><input required maxLength={200} value={fields.name} onChange={(event) => setFields({ ...fields, name: event.target.value })} /></Field>
          <Field label="Slug"><input readOnly value={series.slug} /></Field>
        </div>
        <Field label="Description"><textarea rows={3} maxLength={5000} value={fields.description}
          onChange={(event) => setFields({ ...fields, description: event.target.value })} /></Field>
        <Field label="Artwork URL"><input value={fields.artwork} onChange={(event) => setFields({ ...fields, artwork: event.target.value })} placeholder="https://" /></Field>
        <Notice>{saveDetails.error}</Notice>
        <div className="form-actions"><Button type="submit" disabled={!detailDirty || saveDetails.pending}><Save size={16} /> Save details</Button></div>
      </form>
      <section className="panel form-panel">
        <div className="section-heading split-heading"><div><h2>Member titles</h2><p>Arrange titles in the order they should appear in Stream.</p></div>
          <Button variant="secondary" onClick={() => { setPicker(true); setQuery(''); setSelected([]); }}><Plus size={17} /> Add titles</Button></div>
        {members.length ? <ol className="member-list">{members.map((id, position) => {
          const title = index.get(id);
          if (!title) return null;
          return <li key={id} draggable onDragStart={(event) => { event.dataTransfer.setData('text/plain', id); setDrag(id); }}
            onDragEnd={() => setDrag(undefined)} onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); if (drag) move(members.indexOf(drag), position); setDrag(undefined); }}>
            <GripVertical className="drag-handle" aria-hidden size={19} />
            <Link className="record-link" href={`/${mode}/titles/${id}`}><Thumbnail src={title.metadata.artwork} />
              <span><strong>{title.name}</strong><small>{kindLabel(title.kind)}</small></span></Link>
            <Status>{title.publishedAt ? 'Published' : 'Draft'}</Status>
            <div className="member-actions">
              <Button variant="quiet" className="icon-button" disabled={position === 0} onClick={() => move(position, position - 1)} aria-label={`Move ${title.name} up`}><ArrowUp size={16} /></Button>
              <Button variant="quiet" className="icon-button" disabled={position === members.length - 1} onClick={() => move(position, position + 1)} aria-label={`Move ${title.name} down`}><ArrowDown size={16} /></Button>
              <Button variant="quiet" className="icon-button" onClick={() => setMembers(members.filter((key) => key !== id))} aria-label={`Remove ${title.name}`}><X size={16} /></Button>
            </div>
          </li>;
        })}</ol> : <Empty title="No titles in this series" />}
        <Notice>{saveOrder.error}</Notice>
        <div className="form-actions"><span className="save-indicator">{orderDirty ? 'Unsaved membership changes' : 'All membership changes saved'}</span>
          <Button disabled={!orderDirty || saveOrder.pending} onClick={() => void saveOrder.run(async () => {
            await request('orderSeries', { id: series.id, titleIds: members });
            setOrderBaseline(JSON.stringify(members));
            notify('Series membership saved.');
            await changed();
          })}><Save size={16} /> Save order</Button></div>
      </section>
    </div>
    <Dialog open={picker} title="Add titles to series" onClose={() => setPicker(false)}
      footer={<><Button variant="secondary" onClick={() => setPicker(false)}>Cancel</Button>
        <Button disabled={!selected.length} onClick={() => { setMembers([...members, ...selected]); setPicker(false); }}>Add selected titles</Button></>}>
      <label className="search-field"><Search size={17} /><span className="sr-only">Find titles</span>
        <input placeholder="Search titles" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <div className="title-picker">{choices.map((title) => {
        const member = members.includes(title.id);
        return <label key={title.id}>
          <input type="checkbox" disabled={member} checked={member || selected.includes(title.id)} onChange={(event) =>
            setSelected(event.target.checked ? [...selected, title.id] : selected.filter((id) => id !== title.id))} />
          <Thumbnail src={title.metadata.artwork} /><span><strong>{title.name}</strong><small>{member ? 'Already in this series' : kindLabel(title.kind)}</small></span>
        </label>;
      })}{!choices.length && <p>No titles match your search.</p>}</div>
    </Dialog>
  </>;
}
