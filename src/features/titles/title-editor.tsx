'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ExternalLink, Eye } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Status, Thumbnail } from '@/components/ui/details';
import { LoadFailure, Loading, Notice } from '@/components/ui/feedback';
import { Breadcrumbs, PageHeading } from '@/components/ui/heading';
import { kindLabel } from '@/data/contracts';
import { useResource, useStudio } from '@/data/workspace';
import { Seasons } from '@/features/episodes/seasons';
import { MediaPanel } from '@/features/playback/media-panel';
import { mediaHref } from '@/features/playback/links';
import { ArtworkForm } from './artwork-form';
import { DetailsForm } from './details-form';
import { Publishing } from './publishing';

const allTabs = [
  { name: 'details', label: 'Details' }, { name: 'artwork', label: 'Artwork' },
  { name: 'video', label: 'Video' }, { name: 'episodes', label: 'Seasons & episodes' }, { name: 'publishing', label: 'Publishing' },
];

export function TitleEditor({ id, tab: initialTab }: { id: string; tab?: string }) {
  const { mode, streamUrl } = useStudio();
  const [selected, setSelected] = useState(initialTab ?? 'details');
  const [dirty, setDirty] = useState(false);
  const title = useResource('title', { id }, ['video', 'episodes', 'publishing'].includes(selected) ? 4000 : undefined);
  if (title.loading) return <Loading label="Loading title" />;
  if (!title.data) return <LoadFailure message={title.error || 'Title is unavailable.'} retry={title.refresh} />;

  const record = title.data;
  const isShow = record.kind === 'series';
  const playable = !isShow ? record.playables[0] : undefined;
  const tabs = allTabs.filter(({ name }) => name !== (isShow ? 'video' : 'episodes'));
  const tab = tabs.some(({ name }) => name === selected) ? selected : 'details';
  const canPreview = Boolean(playable?.readyJobId || playable?.legacyReady);
  const previewVersion = record.publishedAt && playable?.readyJobId === playable?.publishedJobId ? 'live' : 'ready';
  return <>
    <Breadcrumbs items={[{ label: 'Titles', href: `/${mode}/titles` }, { label: record.name }]} />
    <PageHeading title={record.name} image={<Thumbnail src={record.metadata.artwork} className="heading-thumbnail" />}
      subtitle={<div className="heading-status"><span>{kindLabel(record.kind)}</span><Status>{record.publishedAt ? 'Published' : 'Draft'}</Status></div>}
      actions={<>
        {canPreview && playable && <ButtonLink variant="secondary" href={mediaHref(mode, record, playable, 'preview', previewVersion)}><Eye size={17} /> Preview</ButtonLink>}
        {mode === 'live' && record.publishedAt && <a className="button button-secondary"
          href={`${streamUrl.replace(/\/$/, '')}/titles/${record.slug}`} target="_blank" rel="noreferrer"><ExternalLink size={16} /> View on Stream</a>}
      </>} />
    <nav className="editor-tabs" aria-label="Title editor sections">
      {tabs.map(({ name, label }) => <button type="button" key={name} aria-current={tab === name ? 'page' : undefined}
        onClick={() => {
          if (name === tab || dirty && !window.confirm('Discard unsaved changes to switch sections?')) return;
          setSelected(name);
          setDirty(false);
          const url = new URL(window.location.href);
          if (name === 'details') url.searchParams.delete('tab');
          else url.searchParams.set('tab', name);
          window.history.replaceState(null, '', url);
        }}>{label}</button>)}
    </nav>
    <Notice>{title.error}</Notice>
    {tab === 'details' && <DetailsForm key={record.id} title={record} changed={title.refresh} onDirty={setDirty} />}
    {tab === 'artwork' && <ArtworkForm key={record.id} title={record} changed={title.refresh} onDirty={setDirty} />}
    {tab === 'episodes' && <Seasons title={record} changed={title.refresh} />}
    {tab === 'video' && playable && <MediaPanel title={record} playable={playable} />}
    {tab === 'publishing' && <Publishing title={record} changed={title.refresh} />}
    {!playable && tab === 'video' && <Notice>No movie video is available. <Link className="text-link" href={`/${mode}/titles`}>Return to Titles</Link></Notice>}
  </>;
}
