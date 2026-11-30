'use client';

import Link from 'next/link';
import { CloudUpload, Eye, Film, ListChecks } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Progress, Status } from '@/components/ui/details';
import { Notice } from '@/components/ui/feedback';
import { playableStatus, type Playable, type Title } from '@/data/contracts';
import { useResource, useStudio } from '@/data/workspace';
import { mediaHref } from './links';

export function MediaPanel({ title, playable }: { title: Title; playable: Playable }) {
  const { mode } = useStudio();
  const active = playable.jobStatus === 'queued' || playable.jobStatus === 'running';
  const job = useResource('job', playable.jobId ? { id: playable.jobId } : null, active ? 3000 : undefined);
  const live = Boolean(title.publishedAt && (playable.publishedJobId || playable.legacyPublished));
  const replacement = live && Boolean(playable.jobId && playable.jobId !== playable.publishedJobId);
  const ready = Boolean(playable.readyJobId || playable.legacyReady);
  const previewReady = ready && (!live || playable.readyJobId !== playable.publishedJobId && !active);
  const jobHref = playable.jobId ? `/${mode}/jobs/${playable.jobId}?title=${encodeURIComponent(title.id)}` : undefined;
  return <section className="panel form-panel">
    <div className="section-heading"><h2>Video</h2><p>Upload a source and review the result before it goes live.</p></div>
    <div className="version-grid">
      {live && <article className="version-card">
        <div className="version-title"><Film size={20} /><h3>Current live version</h3><Status>Published</Status></div>
        <p>This is the video available to viewers.</p>
        <ButtonLink variant="secondary" href={mediaHref(mode, title, playable, 'preview', 'live')}><Eye size={16} /> Preview live version</ButtonLink>
      </article>}
      {(!live || replacement) && <article className="version-card">
        <div className="version-title"><Film size={20} /><h3>{replacement ? 'Replacement version' : 'Source video'}</h3><Status>{playableStatus(playable)}</Status></div>
        {job.data?.filename && <p className="file-name">{job.data.filename}</p>}
        {active && <div className="progress-stack"><Progress value={job.data?.status === 'running' ? job.data.progress : undefined} label="Transcoding progress" />
          <small>{job.data?.status === 'running' ? `${job.data.progress}% processed` : 'Waiting for the transcoder'}</small></div>}
        {!playable.jobId && !ready && <p>Upload the original video to begin processing.</p>}
        {previewReady && <p>The completed encode is ready to review.</p>}
        <Notice>{job.data?.status === 'failed' ? job.data.error : job.error}</Notice>
        <div className="cluster">
          {previewReady && <ButtonLink variant="secondary" href={mediaHref(mode, title, playable, 'preview', 'ready')}>
            <Eye size={16} />{replacement ? 'Preview replacement' : 'Preview video'}
          </ButtonLink>}
          {jobHref && <Link className="text-link with-icon" href={jobHref}><ListChecks size={16} /> View job</Link>}
        </div>
      </article>}
    </div>
    {replacement && <Notice tone="info">The published video stays available while this replacement is prepared.</Notice>}
    <div className="form-actions">
      {active ? <span className="muted">A transcode is already active for this video.</span>
        : <ButtonLink href={mediaHref(mode, title, playable, 'upload')}><CloudUpload size={18} />{live ? 'Upload replacement' : 'Upload source'}</ButtonLink>}
    </div>
  </section>;
}
