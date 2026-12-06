export type Mode = 'live' | 'demo';
export const isMode = (value: string): value is Mode => value === 'live' || value === 'demo';

export type Kind = 'movie' | 'series' | 'documentary' | 'animation' | 'short';
export type JobStatus = 'queued' | 'running' | 'ready' | 'failed';
export type Encoding = { width: number; height: number; tag: string };

export type Metadata = {
  synopsis?: string;
  artwork?: string;
  backdrop?: string;
  thumbnail?: string;
  titleArt?: string;
  genres?: string[];
  cast?: string[];
  year?: number;
  runtime?: number;
  language?: string;
  director?: string;
  rating?: string;
  advisory?: string;
  credits?: string;
};
export type Playable = {
  id: string;
  episodeId?: string;
  seasonId?: string;
  episodeNumber?: number;
  name?: string;
  synopsis?: string;
  readyJobId?: string;
  publishedJobId?: string;
  legacyReady?: boolean;
  legacyPublished?: boolean;
  jobId?: string;
  jobStatus?: JobStatus;
};
export type Season = { id: string; number: number };
export type Title = {
  id: string;
  slug: string;
  name: string;
  kind: Kind;
  metadata: Metadata;
  addedAt: string;
  publishedAt?: string;
  seriesIds: string[];
  seasons: Season[];
  playables: Playable[];
};
export type Series = {
  id: string;
  slug: string;
  name: string;
  description: string;
  artwork?: string;
  titleIds?: string[];
};
export type Job = {
  id: string;
  playableId: string;
  uploadId?: string;
  titleId?: string;
  titleName?: string;
  episodeId?: string;
  episodeName?: string;
  filename?: string;
  status: JobStatus;
  progress: number;
  attempts: number;
  error?: string;
  createdAt: string;
  updatedAt: string;
  result?: { manifestPath?: string; encodings?: Encoding[]; runtime?: number };
};
export type Upload = { id: string; uploadUrl?: string; expiresAt: string };
export type Preview = { url: string; encodings?: Encoding[]; runtime?: number; isSample?: boolean };
export type Editor = { name: string; avatar?: string; role?: 'user' | 'admin' };

export type TitleChange = { name: string } & { [K in keyof Metadata]?: Metadata[K] | null };
export type SeriesChange = { name: string; description: string; artwork?: string | null };
export type JobList = { items: Job[]; coverage: 'all' | 'latest' };
export type MediaLocation = { titleId: string; playableId: string };
export type EpisodeInput = { number: number; name: string; synopsis: string };

type Operations = {
  titles: [object, Title[]];
  title: [{ id: string }, Title];
  createTitle: [{ name: string; slug: string; kind: Kind }, Title];
  saveTitle: [{ id: string; fields: TitleChange }, void];
  setTitleSeries: [{ id: string; seriesIds: string[] }, void];
  publishTitle: [{ id: string; publish: boolean }, void];
  createSeason: [{ titleId: string; number: number }, Season];
  createEpisode: [{ titleId: string; seasonId: string; fields: EpisodeInput }, Playable];
  saveEpisode: [{ titleId: string; id: string; fields: Omit<EpisodeInput, 'number'> }, void];
  publishEpisode: [{ titleId: string; id: string; publish: boolean }, void];
  series: [object, Series[]];
  seriesDetail: [{ id: string }, Series];
  createSeries: [{ slug: string } & SeriesChange, Series];
  saveSeries: [{ id: string; fields: SeriesChange }, void];
  orderSeries: [{ id: string; titleIds: string[] }, void];
  jobs: [object, JobList];
  job: [{ id: string }, Job];
  retryJob: [{ id: string }, Job];
  createUpload: [{ playableId: string; filename: string; byteLength: number }, Upload];
  renewUpload: [{ id: string }, Upload];
  completeUpload: [{ id: string }, Job];
  preview: [MediaLocation & { version: 'ready' | 'live'; jobId?: string }, Preview];
};
export type Operation = keyof Operations;
export type Input<K extends Operation> = Operations[K][0];
export type Output<K extends Operation> = Operations[K][1];
export type StudioRequest = <K extends Operation>(operation: K, input: Input<K>) => Promise<Output<K>>;

export class StudioError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export const kindLabel = (kind: Kind) => ({
  series: 'TV show', movie: 'Movie', documentary: 'Documentary', animation: 'Animation', short: 'Short film',
})[kind];

export function playableStatus(playable?: Playable) {
  if (!playable) return 'No source';
  const replacement = Boolean(playable.publishedJobId || playable.legacyPublished)
    && playable.jobId && playable.jobId !== playable.publishedJobId;
  if (playable.jobStatus === 'queued') return replacement ? 'Replacement queued' : 'Queued';
  if (playable.jobStatus === 'running') return replacement ? 'Processing replacement' : 'Processing';
  if (playable.jobStatus === 'failed') return replacement ? 'Replacement failed' : 'Processing failed';
  if (replacement && playable.readyJobId) return 'Replacement ready';
  if (playable.readyJobId || playable.legacyReady) return 'Ready';
  return 'No source';
}

export function slugify(name: string) {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120);
}

export type Command = { [K in Operation]: { operation: K; input: Input<K> } }[Operation];
