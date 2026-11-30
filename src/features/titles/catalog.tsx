'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, ExternalLink, Film, Plus, Search, SlidersHorizontal, Tv, X } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Status, Thumbnail, shortDate } from '@/components/ui/details';
import { Empty, LoadFailure, Loading, Notice } from '@/components/ui/feedback';
import { PageHeading } from '@/components/ui/heading';
import { kindLabel, playableStatus, type Title } from '@/data/contracts';
import { useResource, useStudio } from '@/data/workspace';

function MediaStatus({ title, mode }: { title: Title; mode: string }) {
  if (mode === 'live' && title.playables.length === 0) return <span className="muted">See editor</span>;
  if (title.kind !== 'series') return <Status>{playableStatus(title.playables[0])}</Status>;
  const published = title.playables.filter((item) => item.publishedJobId || item.legacyPublished).length;
  return <span className="episode-count">{title.playables.length} {title.playables.length === 1 ? 'episode' : 'episodes'}
    {published > 0 && <small>{published} published</small>}
  </span>;
}

export function Catalog() {
  const { mode, streamUrl } = useStudio();
  const catalog = useResource('titles', {}, mode === 'demo' ? 5000 : undefined);
  const [query, setQuery] = useState('');
  const [format, setFormat] = useState('');
  const [publication, setPublication] = useState('');
  const titles = (catalog.data ?? []).filter((title) => {
    const term = query.trim().toLowerCase();
    return (!term || `${title.name} ${title.slug}`.toLowerCase().includes(term))
      && (!format || (format === 'series' ? title.kind === 'series' : title.kind !== 'series'))
      && (!publication || Boolean(title.publishedAt) === (publication === 'published'));
  });
  const clear = () => { setQuery(''); setFormat(''); setPublication(''); };
  return <>
    <PageHeading title="Titles" description="Manage the movies and television shows available on ReelTone."
      actions={<ButtonLink href={`/${mode}/titles/new`}><Plus size={18} /> Create title</ButtonLink>} />
    {catalog.loading ? <Loading label="Loading titles" /> : catalog.error && !catalog.data
      ? <LoadFailure message={catalog.error} retry={catalog.refresh} />
      : <section className="panel catalog" aria-label="Title catalog">
        <Notice>{catalog.error}</Notice>
        <div className="table-toolbar">
          <label className="search-field"><Search size={18} aria-hidden /><span className="sr-only">Search titles</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or slug" />
            {query && <button className="clear-search" type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={16} /></button>}
          </label>
          <div className="filters">
            <SlidersHorizontal className="filter-icon" size={17} aria-hidden />
            <label className="select-wrap"><span className="sr-only">Title type</span>
              <select value={format} onChange={(event) => setFormat(event.target.value)}>
                <option value="">All types</option><option value="movie">Movies</option><option value="series">TV shows</option>
              </select><ChevronDown size={14} aria-hidden />
            </label>
            <label className="select-wrap"><span className="sr-only">Publication status</span>
              <select value={publication} onChange={(event) => setPublication(event.target.value)}>
                <option value="">All statuses</option><option value="draft">Draft</option><option value="published">Published</option>
              </select><ChevronDown size={14} aria-hidden />
            </label>
            {(query || format || publication) && <Button variant="quiet" className="clear-filters" onClick={clear}>Clear filters</Button>}
          </div>
        </div>
        {titles.length ? <>
          <div className="catalog-mobile">{titles.map((title) => <article key={title.id}>
            <Link className="record-link" href={`/${mode}/titles/${title.id}`}>
              <Thumbnail src={title.metadata.artwork} /><span><strong>{title.name}</strong>
                <small>{kindLabel(title.kind)}{title.metadata.year ? ` · ${title.metadata.year}` : ''}</small></span>
            </Link>
            <div className="cluster"><MediaStatus title={title} mode={mode} />
              <Status>{title.publishedAt ? 'Published' : 'Draft'}</Status>
            </div>
          </article>)}</div>
          <div className="table-scroll catalog-desktop"><table className="data-table catalog-table">
          <thead><tr><th>Title</th><th>Type</th><th>Year</th><th>Media status</th><th>Publication</th><th>Added</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{titles.map((title) => (
            <tr key={title.id}>
              <td><Link className="record-link" href={`/${mode}/titles/${title.id}`}>
                <Thumbnail src={title.metadata.artwork} /><span><strong>{title.name}</strong><small>{title.slug}</small></span>
              </Link></td>
              <td><span className="type-label">{title.kind === 'series' ? <Tv size={15} /> : <Film size={15} />}{kindLabel(title.kind)}</span></td>
              <td>{title.metadata.year ?? '—'}</td>
              <td><MediaStatus title={title} mode={mode} /></td>
              <td><Status>{title.publishedAt ? 'Published' : 'Draft'}</Status></td>
              <td className="date-cell">{shortDate(title.addedAt)}</td>
              <td className="row-action">{title.publishedAt && mode === 'live'
                ? <a href={`${streamUrl.replace(/\/$/, '')}/titles/${title.slug}`} className="icon-button button button-quiet"
                    target="_blank" rel="noreferrer" aria-label={`View ${title.name} on Stream`}><ExternalLink size={16} /></a>
                : <Link href={`/${mode}/titles/${title.id}`} className="row-open">Open</Link>}</td>
            </tr>
          ))}</tbody>
        </table></div></> : catalog.data?.length ? <Empty title="No matching titles" action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}>
          Try a different search or filter.
        </Empty> : <Empty title="Your catalog starts here" action={<ButtonLink href={`/${mode}/titles/new`}><Plus size={17} /> Create title</ButtonLink>}>
          Create a movie or TV show to get started.
        </Empty>}
        {titles.length > 0 && <div className="table-footer">{titles.length} {titles.length === 1 ? 'title' : 'titles'}{titles.length !== catalog.data?.length && ` of ${catalog.data?.length}`}</div>}
      </section>}
  </>;
}
