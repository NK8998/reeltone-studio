'use client';

import { useRef, useState } from 'react';
import { CloudUpload, Expand, Film } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Field, Status } from '@/components/ui/details';
import { LoadFailure, Loading, Notice } from '@/components/ui/feedback';
import { Breadcrumbs, PageHeading } from '@/components/ui/heading';
import type { Playable, Preview, Title } from '@/data/contracts';
import { useResource, useStudio } from '@/data/workspace';
import { Publishing } from '@/features/titles/publishing';
import { editorHref, mediaHref, titleHref } from './links';
import { useDash } from './use-dash';

export function PreviewWorkspace({ titleId, playableId, version, jobId }: {
  titleId?: string; playableId: string; version: 'ready' | 'live'; jobId?: string;
}) {
  const { mode } = useStudio();
  const title = useResource('title', titleId ? { id: titleId } : null);
  const item = title.data?.playables.find((entry) => entry.id === playableId);
  if (title.loading) return <Loading label="Loading preview" />;
  if (!title.data || !item) return <>
    <LoadFailure message={title.error || 'Open a movie or episode from the catalog to preview its video.'} retry={title.refresh} />
    <ButtonLink href={`/${mode}/titles`} variant="secondary">Return to Titles</ButtonLink>
  </>;
  return <MediaPreview title={title.data} item={item} version={version} jobId={jobId} refresh={title.refresh} />;
}

function MediaPreview({ title, item, version, jobId, refresh }: {
  title: Title; item: Playable; version: 'ready' | 'live'; jobId?: string; refresh: () => Promise<void>;
}) {
  const { mode } = useStudio();
  const media = useResource('preview', { titleId: title.id, playableId: item.id, version, jobId });
  const back = editorHref(mode, title, item);
  const publication = item.publishedJobId || item.legacyPublished ? 'Published' : 'Draft';
  const canPublish = version === 'ready' && (!jobId || jobId === item.readyJobId);
  return <>
    <Breadcrumbs items={[{ label: 'Titles', href: `/${mode}/titles` }, { label: title.name, href: titleHref(mode, title) },
      ...(item.name ? [{ label: item.name, href: back }] : []), { label: 'Preview' }]} />
    <PageHeading title={item.name ?? title.name} description={version === 'live' ? 'Preview the current published version.' : 'Review the completed encode before publication.'}
      actions={<ButtonLink variant="secondary" href={back}>Return to editor</ButtonLink>} />
    {media.loading ? <Loading label="Loading video preview" /> : !media.data
      ? <LoadFailure message={media.error || 'Playback is unavailable.'} retry={media.refresh} />
      : <div className="page-stack">
        <div className="preview-layout">
          <DASHPlayer key={media.data.url} media={media.data} poster={title.metadata.backdrop || title.metadata.artwork} />
          <aside className="panel form-panel preview-details">
            <div className="section-heading"><h2>Encode details</h2></div>
            <dl className="detail-list">
              <div><dt>Version</dt><dd>{version === 'live' ? 'Current live version' : 'Ready for review'}</dd></div>
              <div><dt>Publication</dt><dd><Status>{publication}</Status></dd></div>
              {!!media.data.encodings?.length && <div><dt>Renditions</dt><dd>{media.data.encodings.map((entry) => entry.tag).join(', ')}</dd></div>}
              {media.data.runtime && <div><dt>Runtime</dt><dd>{media.data.runtime} min</dd></div>}
              {(jobId || (version === 'ready' ? item.readyJobId : item.publishedJobId)) && <div><dt>Job reference</dt>
                <dd className="long-value">{jobId || (version === 'ready' ? item.readyJobId : item.publishedJobId)}</dd></div>}
            </dl>
            <ButtonLink variant="secondary" href={mediaHref(mode, title, item, 'upload')}><CloudUpload size={17} /> Upload replacement</ButtonLink>
          </aside>
        </div>
        {canPublish && <Publishing title={title} episode={item.episodeId ? item : undefined} changed={refresh} />}
      </div>}
  </>;
}

function DASHPlayer({ media, poster }: { media: Preview; poster?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const captions = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [fullscreenError, setFullscreenError] = useState('');
  const dash = useDash(media.url, video, captions);
  return <section className="panel preview-player" aria-label="Video preview player">
    <div className="video-stage" ref={stage}>
      <video ref={video} controls playsInline preload="metadata" poster={poster} aria-label="Video preview" />
      <div ref={captions} className="video-captions" />
    </div>
    <Notice>{dash.error || fullscreenError}</Notice>
    <div className="player-toolbar">
      {media.isSample && <span className="with-icon muted"><Film size={17} /> Demo playback clip</span>}
      {!!dash.tracks.qualities.length && <Field label="Quality"><select value={dash.quality} onChange={(event) => dash.selectQuality(event.target.value)}>
        <option value="auto">Auto</option>
        {dash.tracks.qualities.map((item) => <option key={item.id} value={item.id}>{item.height}p</option>)}
      </select></Field>}
      {!!dash.tracks.audio.length && <Field label="Audio"><select value={dash.audio} onChange={(event) => dash.selectAudio(event.target.value)}>
        {dash.tracks.audio.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select></Field>}
      {!!dash.tracks.text.length && <Field label="Subtitles"><select value={dash.subtitle} onChange={(event) => dash.selectSubtitle(event.target.value)}>
        <option value="off">Off</option>
        {dash.tracks.text.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select></Field>}
      <Button variant="quiet" className="icon-button" aria-label="Fullscreen" onClick={() => {
        const request = document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen();
        void request?.catch(() => setFullscreenError('Fullscreen is unavailable in this browser.'));
      }}><Expand size={17} /></Button>
    </div>
  </section>;
}
