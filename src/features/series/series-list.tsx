'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Thumbnail } from '@/components/ui/details';
import { Empty, LoadFailure, Loading } from '@/components/ui/feedback';
import { PageHeading } from '@/components/ui/heading';
import { useResource, useStudio } from '@/data/workspace';

export function SeriesList() {
  const { mode } = useStudio();
  const series = useResource('series', {});
  const [query, setQuery] = useState('');
  const entries = (series.data ?? []).filter((item) => `${item.name} ${item.slug}`.toLowerCase().includes(query.trim().toLowerCase()));
  const create = <ButtonLink href={`/${mode}/series/new`}><Plus size={18} /> Create series</ButtonLink>;
  return <>
    <PageHeading title="Series" description="Arrange movies and television shows into editorial groups." actions={create} />
    {series.loading ? <Loading label="Loading series" /> : series.error ? <LoadFailure message={series.error} retry={series.refresh} />
      : <section className="panel catalog">
        <div className="table-toolbar"><label className="search-field"><Search size={18} /><span className="sr-only">Search series</span>
          <input placeholder="Search by name or slug" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label></div>
        {entries.length ? <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Series</th><th>Description</th><th>Titles</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{entries.map((item) => <tr key={item.id}>
            <td><Link className="record-link" href={`/${mode}/series/${item.id}`}><Thumbnail src={item.artwork} />
              <span><strong>{item.name}</strong><small>{item.slug}</small></span></Link></td>
            <td>{item.description || '—'}</td><td>{item.titleIds?.length ?? '—'}</td>
            <td><Link className="row-open" href={`/${mode}/series/${item.id}`}>Open</Link></td>
          </tr>)}</tbody>
        </table></div> : <Empty title={query ? 'No matching series' : 'Create your first series'}
          action={query ? undefined : create}>{query ? 'Try a different name or slug.' : 'Group related titles and set their display order.'}</Empty>}
      </section>}
  </>;
}
