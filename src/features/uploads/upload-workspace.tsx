'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudUpload, FileVideo, ListChecks, RotateCcw, X } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Progress } from '@/components/ui/details';
import { LoadFailure, Loading, Notice } from '@/components/ui/feedback';
import { Breadcrumbs, PageHeading } from '@/components/ui/heading';
import { useUnsaved } from '@/components/ui/unsaved';
import { StudioError, type Job, type Playable, type Title, type Upload } from '@/data/contracts';
import { useResource, useStudio } from '@/data/workspace';
import { editorHref, titleHref } from '@/features/playback/links';
import { fileSize, simulateTransfer, transferToAzure } from './transfer';

export function UploadWorkspace({ titleId, playableId }: { titleId?: string; playableId: string }) {
  const { mode } = useStudio();
  const title = useResource('title', titleId ? { id: titleId } : null);
  if (title.loading) return <Loading label="Loading upload workspace" />;
  const item = title.data?.playables.find((entry) => entry.id === playableId);
  if (!title.data || !item) return <>
    <LoadFailure message={title.error || 'Open a movie or episode to start its upload.'} retry={title.refresh} />
    <ButtonLink href={`/${mode}/titles`} variant="secondary">Return to Titles</ButtonLink>
  </>;
  return <UploadForm title={title.data} playable={item} />;
}

function UploadForm({ title, playable }: { title: Title; playable: Playable }) {
  const { mode, request, notify } = useStudio();
  const [file, setFile] = useState<File>();
  const [ticket, setTicket] = useState<Upload>();
  const [job, setJob] = useState<Job>();
  const [loading, setLoading] = useState(false);
  const [bytes, setBytes] = useState(0);
  const [committed, setCommitted] = useState(false);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  const [rate, setRate] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const titleName = playable.name ? `${title.name} · ${playable.name}` : title.name;
  const back = editorHref(mode, title, playable);
  const replacement = Boolean(playable.publishedJobId || playable.legacyPublished);
  const percentage = file?.size ? Math.min(100, Math.round(bytes / file.size * 100)) : 0;
  useUnsaved(loading, 'Leaving this page will interrupt the upload. Continue?');
  useEffect(() => () => controller.current?.abort(), []);
  function choose(chosen?: File) {
    if (!chosen || loading || job) return;
    if (!chosen.size) { setError('This file is empty. Choose a source video.'); return; }
    setError('');
    setFile(chosen);
    setTicket(undefined);
    setExpired(false);
    setCommitted(false);
    setBytes(0);
    setRate(0);
  }

  async function start(behavior: 'upload' | 'renew' | 'simulate-expiry' = 'upload') {
    if (!file || controller.current || job) return;
    const transfer = new AbortController();
    controller.current = transfer;
    setError('');
    setLoading(true);
    try {
      let current = ticket;
      if (!current) {
        current = await request('createUpload', { playableId: playable.id, filename: file.name, byteLength: file.size });
        setTicket(current);
      }
      if (behavior === 'simulate-expiry') { setExpired(true); return; }
      if (behavior === 'renew') {
        const renewed = await request('renewUpload', { id: current.id });
        current = { ...current, ...renewed };
        setTicket(current);
        setExpired(false);
      }
      if (transfer.signal.aborted) return;
      if (!committed) {
        if (Date.parse(current.expiresAt) <= Date.now()) { setExpired(true); return; }
        const started = performance.now();
        setBytes(0);
        setRate(0);
        const progress = (loaded: number) => {
          setBytes(loaded);
          const seconds = (performance.now() - started) / 1000;
          if (seconds >= 0.5) setRate(loaded / seconds);
        };
        if (mode === 'demo') await simulateTransfer(file, transfer.signal, progress);
        else {
          if (!current.uploadUrl) throw new StudioError('The server did not provide an upload link.', 503);
          await transferToAzure(current.uploadUrl, file, transfer.signal, progress);
        }
        setCommitted(true);
      }
      if (transfer.signal.aborted) return;
      const result = await request('completeUpload', { id: current.id });
      setJob(result);
      notify('Source uploaded and queued for processing.');
    } catch (failure) {
      const code = (failure as { statusCode?: number })?.statusCode;
      if (transfer.signal.aborted) setError('Upload interrupted. Select Upload video to try again.');
      else if (code === 401 || code === 403) setExpired(true);
      else setError(failure instanceof StudioError ? failure.message
        : 'The upload could not be completed. Check your connection and try again.');
    } finally {
      controller.current = null;
      setLoading(false);
    }
  }

  return <>
    <Breadcrumbs items={[{ label: 'Titles', href: `/${mode}/titles` }, { label: title.name, href: titleHref(mode, title) },
      ...(playable.name ? [{ label: playable.name, href: back }] : []), { label: 'Upload source video' }]} />
    <PageHeading title="Upload source video" description="Upload the original video for processing and streaming on ReelTone." />
    <section className="panel upload-panel">
      {job ? <div className="upload-complete">
        <CheckCircle2 size={38} /><h2>Source uploaded successfully</h2>
        <p>{file?.name} is queued for transcoding.</p>
        <div className="cluster"><ButtonLink href={`/${mode}/jobs/${job.id}?title=${title.id}`}><ListChecks size={17} /> View processing job</ButtonLink>
          <ButtonLink href={back} variant="secondary">Return to editor</ButtonLink></div>
      </div> : <div className="upload-grid">
        <div className={`drop-zone ${drag ? 'drop-active' : ''}`} onDragOver={(event) => {
          event.preventDefault();
          if (!loading) setDrag(true);
        }} onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDrag(false);
        }} onDrop={(event) => { event.preventDefault(); setDrag(false); choose(event.dataTransfer.files[0]); }}>
          <input ref={fileInput} type="file" accept="video/*,.mkv,.mov,.mp4,.mxf,.webm" className="sr-only" tabIndex={-1}
            aria-label="Source video file" onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ''; }} />
          <span className="upload-icon">{file ? <FileVideo size={27} /> : <CloudUpload size={27} />}</span>
          <h2>{file ? file.name : 'Select a source video'}</h2>
          {loading ? <div className="upload-progress">
            <Progress label="Upload progress" value={percentage} />
            <p>{fileSize(bytes)} of {fileSize(file?.size ?? 0)} <strong>{percentage}%</strong></p>
            {rate > 0 && percentage < 100 && mode === 'live' && <small>{fileSize(rate)}/s</small>}
            {percentage === 100 && <small>Submitting for processing…</small>}
          </div> : <>
            <p>{file ? fileSize(file.size) : 'Drag a file here, or choose one from your device.'}</p>
            <Button variant={file ? 'secondary' : 'primary'} onClick={() => fileInput.current?.click()}><CloudUpload size={17} />{file ? 'Change file' : 'Select video'}</Button>
          </>}
        </div>
        <div className="upload-context">
          <div className="section-heading"><h2>Upload details</h2></div>
          <dl className="detail-list">
            <div><dt>Title</dt><dd>{titleName}</dd></div>
            <div><dt>Upload type</dt><dd>{replacement ? 'Replacement video' : 'New source video'}</dd></div>
            <div><dt>Selected file</dt><dd>{file?.name ?? 'No file selected'}</dd></div>
            <div><dt>Destination</dt><dd>{mode === 'demo' ? 'Demo workspace' : 'ReelTone source storage'}</dd></div>
          </dl>
          {expired && <Notice>Replace the expired upload link to continue. The transfer starts again from the beginning.</Notice>}
          <Notice>{error}</Notice>
          <div className="cluster">
            {loading ? <Button variant="secondary" onClick={() => controller.current?.abort()}><X size={16} /> Cancel upload</Button>
              : expired ? <Button onClick={() => void start('renew')}><RotateCcw size={16} /> Renew upload link</Button>
                : <Button disabled={!file} onClick={() => void start()}><CloudUpload size={17} />{committed ? 'Submit for processing' : 'Upload video'}</Button>}
            {mode === 'demo' && file && !loading && !expired && !committed &&
              <Button variant="quiet" onClick={() => void start('simulate-expiry')}>Simulate expired link</Button>}
          </div>
          <ButtonLink href={back} variant="quiet">Return to editor</ButtonLink>
        </div>
      </div>}
    </section>
  </>;
}
