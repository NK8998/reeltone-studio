'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress, Status, shortDate } from '@/components/ui/details';
import { Empty, LoadFailure, Loading, Notice } from '@/components/ui/feedback';
import { PageHeading } from '@/components/ui/heading';
import { type Job, type JobStatus, type Mode } from '@/data/contracts';
import { useResource, useStudio } from '@/data/workspace';
import { jobLabel, jobStatuses } from './job-labels';

function jobHref(mode: Mode, job: Job) {
  return `/${mode}/jobs/${job.id}${job.titleId ? `?title=${encodeURIComponent(job.titleId)}` : ''}`;
}

function identity(job: Job) {
  return { name: job.episodeName ?? job.titleName ?? 'Transcode job',
    context: job.episodeName && job.titleName ? job.titleName : job.filename ?? job.id };
}

export function JobsList() {
  const { mode } = useStudio();
  const jobs = useResource('jobs', {}, mode === 'demo' ? 3000 : undefined);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<JobStatus | ''>('');
  const all = jobs.data?.items ?? [];
  const items = all.filter((job) => (!status || job.status === status)
    && `${job.titleName ?? ''} ${job.episodeName ?? ''} ${job.filename ?? ''} ${job.id}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <PageHeading title="Jobs" description="Monitor video processing and manage failed transcodes."
      actions={<Button variant="secondary" onClick={() => void jobs.refresh()}><RefreshCw size={16} /> Refresh jobs</Button>} />
    {jobs.loading ? <Loading label="Loading jobs" /> : jobs.error && !jobs.data ? <LoadFailure message={jobs.error} retry={jobs.refresh} />
      : <>
        {jobs.data?.coverage === 'latest' && <Notice tone="info">Showing the latest jobs for the 50 most recently added titles.</Notice>}
        <div className="job-summary" aria-label="Filter by job status">
          {jobStatuses.map((item) => <button type="button" key={item} onClick={() => setStatus(status === item ? '' : item)}
            aria-pressed={status === item}><Status>{jobLabel[item]}</Status><strong>{all.filter((job) => job.status === item).length}</strong></button>)}
        </div>
        <section className="panel catalog">
          <Notice>{jobs.error}</Notice>
          <div className="table-toolbar">
            <label className="search-field"><Search size={18} /><span className="sr-only">Search jobs</span>
              <input placeholder="Search title, episode, or job ID" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <label className="select-wrap"><span className="sr-only">Job status</span><select value={status} onChange={(event) => setStatus(event.target.value as JobStatus | '')}>
              <option value="">All statuses</option>
              {jobStatuses.map((item) => <option key={item} value={item}>{jobLabel[item]}</option>)}
            </select><ChevronDown size={14} /></label>
          </div>
          {items.length ? <>
            <div className="jobs-mobile">{items.map((job) => {
              const entry = identity(job);
              return <article key={job.id}>
                <Link href={jobHref(mode, job)} className="record-link"><span><strong>{entry.name}</strong>
                  <small>{entry.context}</small></span></Link>
                <div className="cluster"><Status>{jobLabel[job.status]}</Status>
                  <span className="muted">{job.attempts} {job.attempts === 1 ? 'attempt' : 'attempts'}</span>
                  <span className="muted">{shortDate(job.updatedAt)}</span></div>
                {job.status === 'running' && <div className="inline-progress">
                  <Progress value={job.progress} label={`Progress for ${entry.name}`} /><small>{job.progress}%</small>
                </div>}
              </article>;
            })}</div>
            <div className="table-scroll jobs-desktop"><table className="data-table jobs-table">
            <thead><tr><th>Job</th><th>Status</th><th>Progress</th><th>Attempts</th><th>Updated</th><th><span className="sr-only">Open</span></th></tr></thead>
            <tbody>{items.map((job) => {
              const href = jobHref(mode, job);
              const entry = identity(job);
              return <tr key={job.id}>
                <td><Link href={href} className="record-link"><span><strong>{entry.name}</strong>
                  <small>{entry.context}</small></span></Link></td>
                <td><Status>{jobLabel[job.status]}</Status></td>
                <td className="progress-cell">{job.status === 'running' ? <div className="inline-progress">
                  <Progress value={job.progress} label={`Progress for ${job.titleName ?? 'job'}`} /><span>{job.progress}%</span>
                </div> : job.status === 'ready' ? '100%' : '—'}</td>
                <td>{job.attempts}</td><td className="date-cell">{shortDate(job.updatedAt)}</td>
                <td><Link href={href} className="row-open">Open</Link></td>
              </tr>;
            })}</tbody>
          </table></div></> : <Empty title={all.length ? 'No matching jobs' : 'No transcode jobs yet'}>{all.length
            ? 'Try a different search or status.' : 'Jobs appear here after you finish uploading a source video.'}</Empty>}
          {!!items.length && <div className="table-footer">{items.length} {items.length === 1 ? 'job' : 'jobs'}</div>}
        </section>
      </>}
  </>;
}
