'use client';

import { useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { longDate, Progress, Status } from '@/components/ui/details';
import { LoadFailure, Loading, Notice } from '@/components/ui/feedback';
import { Breadcrumbs, PageHeading } from '@/components/ui/heading';
import { useAction, useResource, useStudio } from '@/data/workspace';
import { editorHref, mediaHref } from '@/features/playback/links';
import { jobError, jobLabel } from './job-labels';

export function JobDetail({ id, titleId }: { id: string; titleId?: string }) {
  const { mode, request, notify } = useStudio();
  const job = useResource('job', { id }, 3000);
  const associated = titleId ?? job.data?.titleId;
  const title = useResource('title', associated ? { id: associated } : null);
  const action = useAction();
  const [retry, setRetry] = useState(false);
  if (job.loading) return <Loading label="Loading job" />;
  if (!job.data) return <LoadFailure message={job.error || 'Job could not be found.'} retry={job.refresh} />;
  const current = job.data;
  const media = title.data?.playables.find((item) => item.id === current.playableId);
  const name = media?.name ?? title.data?.name ?? current.episodeName ?? current.titleName;
  const description = name ? `Transcode for ${name}` : undefined;
  return <>
    <Breadcrumbs items={[{ label: 'Jobs', href: `/${mode}/jobs` }, { label: name || 'Job details' }]} />
    <PageHeading title="Job details" description={description} actions={<>
      {title.data && media && <ButtonLink variant="secondary" href={editorHref(mode, title.data, media)}>Open editor</ButtonLink>}
      {current.status === 'ready' && title.data && media && <ButtonLink href={mediaHref(mode, title.data, media, 'preview', 'ready', current.id)}>
        <Eye size={17} /> Preview encode
      </ButtonLink>}
      {current.status === 'failed' && <Button onClick={() => setRetry(true)}><RotateCcw size={16} /> Retry job</Button>}
    </>} />
    <section className="panel form-panel narrow-panel">
      <div className="section-heading split-heading"><h2>Processing</h2><Status>{jobLabel[current.status]}</Status></div>
      {current.status === 'queued' || current.status === 'running' ? <div className="progress-stack">
        <Progress label="Transcode progress" value={current.status === 'running' ? current.progress : undefined} />
        <small>{current.status === 'running' ? `${current.progress}% processed` : 'Waiting for the transcoder'}</small>
      </div> : null}
      <dl className="detail-list">
        <div><dt>Job ID</dt><dd className="long-value">{current.id}</dd></div>
        {current.filename && <div><dt>Source</dt><dd>{current.filename}</dd></div>}
        <div><dt>Attempts</dt><dd>{current.attempts}</dd></div>
        <div><dt>Created</dt><dd>{longDate(current.createdAt)}</dd></div>
        <div><dt>{current.status === 'ready' ? 'Completed' : 'Updated'}</dt><dd>{longDate(current.updatedAt)}</dd></div>
        {!!current.result?.encodings?.length && <div><dt>Renditions</dt><dd>{current.result.encodings.map((item) => item.tag).join(', ')}</dd></div>}
      </dl>
      {current.status === 'failed' && <>
        <Notice>The transcode failed. Retry the job or return to its editor to choose another source.</Notice>
        {current.error && <details className="failure-details"><summary>Failure details</summary><p>{jobError(current.error)}</p></details>}
      </>}
      <Notice>{job.error}</Notice>
    </section>
    <Dialog open={retry} title="Retry this transcode?" description="The server will queue another attempt for this source."
      onClose={() => { if (!action.pending) setRetry(false); }}
      footer={<><Button variant="secondary" disabled={action.pending} onClick={() => setRetry(false)}>Cancel</Button>
        <Button disabled={action.pending} onClick={() => void action.run(async () => {
          await request('retryJob', { id });
          setRetry(false);
          notify('Job queued for retry.');
          await job.refresh();
        })}>{action.pending ? 'Retrying…' : 'Retry job'}</Button></>}>
      <Notice>{action.error}</Notice>
    </Dialog>
  </>;
}
