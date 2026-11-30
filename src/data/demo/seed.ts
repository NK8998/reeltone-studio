import type { Encoding, Job, JobStatus, Metadata, Playable, Series, Title } from '../contracts';
import editorial from './editorial.json';
import assetRows from './assets.json';

export type DemoJob = Job & { duration?: number };
export type DemoUpload = {
  id: string; playableId: string; filename: string; byteLength: number; expiresAt: string; jobId?: string;
};
export type DemoState = { titles: Title[]; series: Series[]; jobs: DemoJob[]; uploads: DemoUpload[] };

type EditorialEpisode = { id: string; name: string; synopsis: string; artwork?: string; runtime?: number };
type Entry = Metadata & {
  id: string; name: string; slug: string; kind: Title['kind'];
  seasons?: { number: number; episodes: EditorialEpisode[] }[];
};

const assetMap = new Map(assetRows.map((asset) => [asset.id, asset]));
const localArt = new Set([
  'qyCRPfq5dqN', '09FzuIegOe1', '9tVaE75Y2mP', 'BOxEbOGta6t', 'qj4awgAXvz9', 'MWUgTyw7BkJ',
  'HLQKrW-rqrf', 'hfGA5kRN0A7', 'KEP9F44suKL',
]);
const catalog = editorial as Entry[];

export function seedDemo(): DemoState {
  const jobs: DemoJob[] = [];
  const now = Date.now();
  function playable(assetId: string, title: Title, status?: JobStatus, episode?: Omit<Playable, 'id'>): Playable {
    const id = `demo-media-${assetId}`;
    const item: Playable = { id, ...episode };
    if (!status) return item;
    const jobId = `demo-job-${assetId}`;
    const time = new Date(now - (status === 'running' ? 55000 : status === 'queued' ? 0 : 86400000)).toISOString();
    const ready = status === 'ready';
    jobs.push({
      id: jobId, playableId: id, titleId: title.id, titleName: title.name,
      episodeId: episode?.episodeId, episodeName: episode?.name,
      filename: `${title.slug}${episode ? `-e${episode.episodeNumber}` : ''}.mov`,
      status, progress: ready ? 100 : status === 'running' ? 42 : 0, attempts: status === 'failed' ? 3 : status === 'queued' ? 0 : 1,
      error: status === 'failed' ? 'The source audio track could not be decoded. Retry the job or upload a new source.' : undefined,
      createdAt: time, updatedAt: time, duration: status === 'running' ? 150000 : status === 'queued' ? 75000 : undefined,
      result: ready ? { encodings: assetMap.get(assetId)?.encodings as Encoding[] | undefined, runtime: title.metadata.runtime } : undefined,
    });
    return { ...item, jobId, jobStatus: status, readyJobId: ready ? jobId : undefined };
  }
  const titles = catalog.map(({ id: sourceId, name, slug, kind, seasons, ...metadata }, index) => {
    const asset = assetMap.get(sourceId);
    const id = `demo-title-${slug}`;
    const title: Title = {
      id, slug, name, kind, metadata: {
        ...metadata,
        artwork: metadata.artwork ?? (localArt.has(sourceId) ? `/artwork/${sourceId}.jpg` : undefined),
        backdrop: slug === 'the-quiet-tide' ? '/artwork/editorial-quiet-tide.jpg' : metadata.artwork,
      },
      addedAt: asset?.addedAt ?? new Date(now - index * 86400000).toISOString(),
      seriesIds: [], seasons: [], playables: [],
    };
    if (seasons) {
      for (const season of seasons) {
        const seasonId = `${id}-season-${season.number}`;
        title.seasons.push({ id: seasonId, number: season.number });
        for (const [position, episode] of season.episodes.entries()) {
          const status = position < 2 ? 'ready' : position === 2 ? 'running' : undefined;
          const entry = playable(episode.id, title, status, {
            episodeId: `${seasonId}-episode-${position + 1}`, seasonId, episodeNumber: position + 1,
            name: episode.name, synopsis: episode.synopsis,
          });
          if (!position) entry.publishedJobId = entry.readyJobId;
          title.playables.push(entry);
        }
      }
      if (title.playables.some((item) => item.publishedJobId)) title.publishedAt = title.addedAt;
    } else {
      const status = index === 2 ? 'running' : index === 4 ? 'failed' : index === 6 ? 'queued' : index % 5 === 3 ? undefined : 'ready';
      const item = playable(sourceId, title, status);
      if (index === 0 || status === 'ready' && index !== 1) {
        title.publishedAt = title.addedAt;
        item.publishedJobId = item.readyJobId;
      }
      if (index === 0) {
        const replacement = playable(`${sourceId}-replacement`, title, 'running');
        const job = jobs.at(-1)!;
        job.playableId = item.id;
        job.filename = `${title.slug}-replacement.mov`;
        item.jobId = replacement.jobId;
        item.jobStatus = replacement.jobStatus;
      }
      title.playables.push(item);
    }
    return title;
  });

  const knownAssets = new Set(titles.flatMap((title) => title.playables.map(({ id }) => id.slice('demo-media-'.length))));
  const archived = assetRows.filter((asset) => !knownAssets.has(asset.id));
  for (const asset of archived) {
    jobs.push({
      id: `demo-archive-${asset.id}`, playableId: `demo-media-${asset.id}`, status: 'ready',
      titleName: 'Imported source', progress: 100, attempts: 1, createdAt: asset.addedAt, updatedAt: asset.addedAt,
      result: { encodings: asset.encodings as Encoding[] },
    });
  }
  const series: Series[] = [
    { id: 'demo-series-coastal', slug: 'coastal-stories', name: 'Coastal Stories', description: 'Stories shaped by remote shores and life at the water’s edge.',
      artwork: '/artwork/editorial-quiet-tide.jpg', titleIds: titles.slice(0, 3).map((title) => title.id) },
    { id: 'demo-series-after-dark', slug: 'after-dark', name: 'After Dark', description: 'Mysteries and thrillers that unfold after nightfall.',
      artwork: '/artwork/9jYSgkCgJZb-alt1.jpg', titleIds: titles.slice(3, 7).map((title) => title.id) },
  ];
  return { titles, series, jobs, uploads: [] };
}
