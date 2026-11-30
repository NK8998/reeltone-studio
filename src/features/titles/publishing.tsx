'use client';

import { useState } from 'react';
import { CheckCircle2, Circle, Eye, Globe2, Undo2 } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Status } from '@/components/ui/details';
import { Notice } from '@/components/ui/feedback';
import { type Playable, type Title } from '@/data/contracts';
import { useAction, useStudio } from '@/data/workspace';
import { mediaHref } from '@/features/playback/links';

export function Publishing({ title, episode, changed }: { title: Title; episode?: Playable; changed: () => Promise<void> }) {
  const { mode, streamUrl, request, notify } = useStudio();
  const action = useAction();
  const [decision, setDecision] = useState<'publish' | 'withdraw'>();
  const isShow = title.kind === 'series' && !episode;
  const item = episode ?? title.playables[0];
  const published = episode ? Boolean(episode.publishedJobId || episode.legacyPublished) : Boolean(title.publishedAt);
  const ready = isShow ? title.playables.some((video) => video.publishedJobId || video.legacyPublished) : Boolean(item?.readyJobId || item?.legacyReady);
  const replacement = !isShow && published && item?.readyJobId && item.readyJobId !== item.publishedJobId;
  const label = episode?.name ?? title.name;
  const last = episode && title.publishedAt && title.playables.filter((video) => video.publishedJobId || video.legacyPublished).length === 1;
  const requirement = isShow ? 'At least one published episode' : 'A completed video encode';
  const publishLabel = replacement ? 'Publish replacement' : 'Publish';
  return <section className="panel form-panel publishing-panel">
    <div className="section-heading"><h2>Publishing</h2><p>Control when {episode ? 'this episode' : 'this title'} appears in ReelTone Stream.</p></div>
    <div className="publish-summary"><span>Publication</span><Status>{published ? 'Published' : 'Draft'}</Status></div>
    <div className="requirements"><h3>Requirements</h3>
      <div>{ready ? <CheckCircle2 size={19} className="success-text" /> : <Circle size={18} />}{requirement}</div>
    </div>
    {published && episode && !title.publishedAt && <Notice tone="info">Publish the parent show to make this episode visible in Stream.</Notice>}
    {!ready && <p className="muted">{isShow ? 'Publish a ready episode to make this show eligible.' : 'Upload a source and wait for the transcode to finish.'}</p>}
    <div className="cluster">
      {!isShow && item && ready && <ButtonLink variant="secondary" href={mediaHref(mode, title, item, 'preview',
        published && !replacement && title.publishedAt ? 'live' : 'ready')}><Eye size={16} /> Preview video</ButtonLink>}
      {(!published || replacement) && <Button onClick={() => setDecision('publish')} disabled={!ready}><Globe2 size={16} />{publishLabel}</Button>}
      {published && <Button onClick={() => setDecision('withdraw')} variant="secondary"><Undo2 size={16} /> Withdraw</Button>}
      {mode === 'live' && title.publishedAt && published && <a className="text-link" href={`${streamUrl.replace(/\/$/, '')}/titles/${title.slug}`} target="_blank" rel="noreferrer">View on Stream</a>}
    </div>
    <Dialog open={Boolean(decision)} onClose={() => { if (!action.pending) setDecision(undefined); }}
      title={decision === 'withdraw' ? `Withdraw ${label}?` : `${publishLabel} for ${label}?`}
      description={decision === 'withdraw'
        ? last ? `Withdrawing this episode will also withdraw ${title.name} from ReelTone Stream because it is the last published episode.`
          : 'Viewers will no longer find this content in ReelTone Stream.'
        : replacement ? 'This encode will replace the version currently available to viewers.'
          : episode && !title.publishedAt ? 'This episode will appear in Stream once its parent show is published.'
            : 'This content will become available to viewers in ReelTone Stream.'}
      footer={<><Button variant="secondary" disabled={action.pending} onClick={() => setDecision(undefined)}>Cancel</Button>
        <Button variant={decision === 'withdraw' ? 'danger' : 'primary'} disabled={action.pending} onClick={() => void action.run(async () => {
          const publish = decision === 'publish';
          if (episode?.episodeId) await request('publishEpisode', { titleId: title.id, id: episode.episodeId, publish });
          else await request('publishTitle', { id: title.id, publish });
          setDecision(undefined);
          notify(publish ? 'Published.' : 'Withdrawn.');
          await changed();
        })}>{action.pending ? 'Saving…' : decision === 'withdraw' ? 'Withdraw' : publishLabel}</Button></>}>
      <Notice>{action.error}</Notice>
    </Dialog>
  </section>;
}
