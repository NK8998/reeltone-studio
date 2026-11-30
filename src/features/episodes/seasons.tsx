'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Layers, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Status } from '@/components/ui/details';
import { Dialog } from '@/components/ui/dialog';
import { Empty, Notice } from '@/components/ui/feedback';
import { playableStatus, type Title } from '@/data/contracts';
import { useAction, useStudio } from '@/data/workspace';

type Add = 'season' | 'episode';

export function Seasons({ title, changed }: { title: Title; changed: () => Promise<void> }) {
  const { mode, request, notify } = useStudio();
  const [selected, setSelected] = useState(title.seasons[0]?.id);
  const season = title.seasons.find((item) => item.id === selected) ?? title.seasons[0];
  const episodes = title.playables.filter((item) => item.seasonId === season?.id)
    .sort((a, b) => (a.episodeNumber ?? 0) - (b.episodeNumber ?? 0));
  const [add, setAdd] = useState<Add>();
  const [number, setNumber] = useState(1);
  const [name, setName] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const action = useAction();
  const published = title.playables.filter((item) => item.publishedJobId || item.legacyPublished).length;
  const ready = title.playables.filter((item) => (item.readyJobId || item.legacyReady) && !item.publishedJobId && !item.legacyPublished).length;
  const processing = title.playables.filter((item) => item.jobStatus === 'running' || item.jobStatus === 'queued').length;

  function open(kind: Add) {
    setNumber(kind === 'season' ? Math.max(0, ...title.seasons.map((item) => item.number)) + 1
      : Math.max(0, ...episodes.map((episode) => episode.episodeNumber ?? 0)) + 1);
    setName('');
    setSynopsis('');
    setAdd(kind);
  }

  return <section className="panel form-panel">
    <div className="section-heading split-heading"><div><h2>Seasons &amp; episodes</h2>
      <p>{title.playables.length} {title.playables.length === 1 ? 'episode' : 'episodes'} · {published} published · {ready} ready · {processing} processing</p></div>
      <div className="cluster"><Button variant="secondary" onClick={() => open('season')}><Layers size={16} /> Add season</Button>
        {season && <Button onClick={() => open('episode')}><Plus size={17} /> Add episode</Button>}</div>
    </div>
    <Notice>{!add && action.error}</Notice>
    {season ? <>
      <div className="season-switch" aria-label="Season">
        {title.seasons.map((item) => <Button key={item.id} variant={item.id === season.id ? 'primary' : 'secondary'}
          aria-pressed={item.id === season.id} onClick={() => setSelected(item.id)}>Season {item.number}</Button>)}
      </div>
      {episodes.length ? <div className="table-scroll"><table className="data-table episode-table">
        <thead><tr><th>Episode</th><th>Media status</th><th>Publication</th><th><span className="sr-only">Open</span></th></tr></thead>
        <tbody>{episodes.map((episode) => {
          const href = `/${mode}/titles/${title.id}/episodes/${episode.episodeId}`;
          return <tr key={episode.id}>
            <td><Link href={href} className="record-link"><span className="episode-index">{episode.episodeNumber}</span><strong>{episode.name}</strong></Link></td>
            <td><Status>{playableStatus(episode)}</Status></td><td><Status>{episode.publishedJobId || episode.legacyPublished ? 'Published' : 'Draft'}</Status></td>
            <td><Link className="row-open" href={href}>Open</Link></td>
          </tr>;
        })}</tbody>
      </table></div> : <Empty title="This season is empty" action={<Button onClick={() => open('episode')}><Plus size={17} /> Add episode</Button>} />}
    </> : <Empty title="This show has no seasons" action={<Button onClick={() => open('season')}><Plus size={17} /> Add season</Button>} />}
    <Dialog open={Boolean(add)} title={add === 'season' ? 'Add season' : 'Add episode'} onClose={() => { if (!action.pending) setAdd(undefined); }}
      footer={<><Button variant="secondary" disabled={action.pending} onClick={() => setAdd(undefined)}>Cancel</Button>
        <Button type="submit" form="add-season-or-episode" disabled={action.pending}>{action.pending ? 'Adding…' : 'Add'}</Button></>}>
      <form id="add-season-or-episode" className="field-stack" onSubmit={(event) => {
        event.preventDefault();
        void action.run(async () => {
          if (add === 'season') {
            const created = await request('createSeason', { titleId: title.id, number });
            setSelected(created.id);
          } else if (season) {
            await request('createEpisode', { titleId: title.id, seasonId: season.id, fields: { number, name: name.trim(), synopsis } });
          }
          notify(add === 'season' ? 'Season added.' : 'Episode added.');
          setAdd(undefined);
          await changed();
        });
      }}>
        <Field label={add === 'season' ? 'Season number' : 'Episode number'}>
          <input type="number" min={1} max={add === 'season' ? 1000 : 10000} required value={Number.isNaN(number) ? '' : number}
            onChange={(event) => setNumber(event.target.valueAsNumber)} />
        </Field>
        {add === 'episode' && <>
          <Field label="Episode name"><input required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} /></Field>
          <Field label="Synopsis"><textarea rows={3} maxLength={5000} value={synopsis} onChange={(event) => setSynopsis(event.target.value)} /></Field>
        </>}
        <Notice>{action.error}</Notice>
      </form>
    </Dialog>
  </section>;
}
