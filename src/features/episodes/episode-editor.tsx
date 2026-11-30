'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Status, Thumbnail } from '@/components/ui/details';
import { LoadFailure, Loading, Notice } from '@/components/ui/feedback';
import { Breadcrumbs, PageHeading } from '@/components/ui/heading';
import { useUnsaved } from '@/components/ui/unsaved';
import type { Playable, Title } from '@/data/contracts';
import { useAction, useResource, useStudio } from '@/data/workspace';
import { MediaPanel } from '@/features/playback/media-panel';
import { Publishing } from '@/features/titles/publishing';

export function EpisodeEditor({ titleId, episodeId }: { titleId: string; episodeId: string }) {
  const title = useResource('title', { id: titleId }, 4000);
  const episode = title.data?.playables.find((item) => item.episodeId === episodeId);
  if (title.loading) return <Loading label="Loading episode" />;
  if (!title.data || !episode) return <LoadFailure message={title.error || 'Episode could not be found.'} retry={title.refresh} />;
  return <EpisodeDetails title={title.data} episode={episode} changed={title.refresh} error={title.error} />;
}

function EpisodeDetails({ title, episode, changed, error }: { title: Title; episode: Playable; changed: () => Promise<void>; error?: string }) {
  const { mode, request, notify } = useStudio();
  const action = useAction();
  const [name, setName] = useState(episode.name ?? '');
  const [synopsis, setSynopsis] = useState(episode.synopsis ?? '');
  const [baseline, setBaseline] = useState(JSON.stringify([name, synopsis]));
  const current = JSON.stringify([name, synopsis]);
  const dirty = baseline !== current;
  useUnsaved(dirty);
  const season = title.seasons.find((item) => item.id === episode.seasonId);
  return <>
    <Breadcrumbs items={[{ label: 'Titles', href: `/${mode}/titles` },
      { label: title.name, href: `/${mode}/titles/${title.id}?tab=episodes` }, { label: `Season ${season?.number ?? ''}` },
      { label: `Episode ${episode.episodeNumber}` }]} />
    <PageHeading title={episode.name ?? 'Episode'} image={<Thumbnail src={title.metadata.artwork} className="heading-thumbnail" />}
      subtitle={<div className="heading-status"><span>Season {season?.number} · Episode {episode.episodeNumber}</span>
        <Status>{episode.publishedJobId || episode.legacyPublished ? 'Published' : 'Draft'}</Status></div>} />
    <Notice>{error}</Notice>
    <div className="page-stack">
      <form className="panel form-panel" onSubmit={(event) => {
        event.preventDefault();
        void action.run(async () => {
          await request('saveEpisode', { titleId: title.id, id: episode.episodeId!, fields: { name: name.trim(), synopsis } });
          setBaseline(current);
          notify('Episode details saved.');
          await changed();
        });
      }}>
        <div className="section-heading"><h2>Episode details</h2></div>
        <div className="field-grid">
          <Field label="Episode name"><input required value={name} maxLength={200} onChange={(event) => setName(event.target.value)} /></Field>
          <Field label="Episode number"><input value={episode.episodeNumber ?? ''} readOnly /></Field>
        </div>
        <Field label="Synopsis"><textarea rows={5} maxLength={5000} value={synopsis} onChange={(event) => setSynopsis(event.target.value)} /></Field>
        <Notice>{action.error}</Notice>
        <div className="form-actions"><span className="save-indicator">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
          <Button type="submit" disabled={!dirty || action.pending}><Save size={16} />{action.pending ? 'Saving…' : 'Save changes'}</Button></div>
      </form>
      <MediaPanel title={title} playable={episode} />
      <Publishing title={title} episode={episode} changed={changed} />
    </div>
  </>;
}
