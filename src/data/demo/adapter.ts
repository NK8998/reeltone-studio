import { StudioError, type Command, type Job, type Playable, type StudioRequest, type Title } from '../contracts';
import { seedDemo, type DemoState } from './seed';

const storageKey = 'reeltone-studio:demo:v1';
const now = () => new Date().toISOString();
const id = () => `demo-${crypto.randomUUID()}`;

function requireItem<T>(value: T | undefined, label: string) {
  if (!value) throw new StudioError(`${label} could not be found.`, 404);
  return value;
}

function requireState(value: unknown, explanation: string) {
  if (!value) throw new StudioError(explanation, 409);
}

function validateSlug(slug: string) {
  if (slug.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new StudioError('Use lowercase letters, numbers, and hyphens in the slug.', 400);
  }
}

function media(state: DemoState, playableId: string) {
  const title = requireItem(state.titles.find((item) => item.playables.some((p) => p.id === playableId)), 'Title');
  const playable = requireItem(title.playables.find((item) => item.id === playableId), 'Video');
  return { title, playable };
}

function read() {
  const saved = localStorage.getItem(storageKey);
  const state: DemoState = saved ? JSON.parse(saved) : seedDemo();
  for (const job of state.jobs) {
    if (job.status !== 'queued' && job.status !== 'running') continue;
    const elapsed = Date.now() - Date.parse(job.createdAt);
    if (elapsed < 2400) continue;
    const duration = job.duration ?? 10500;
    const { title, playable } = media(state, job.playableId);
    const status = elapsed >= duration ? 'ready' : 'running';
    const progress = Math.min(100, Math.round(elapsed / duration * 100));
    if (status !== job.status || progress !== job.progress) {
      Object.assign(job, { status, progress, attempts: Math.max(1, job.attempts), updatedAt: now() });
    }
    if (playable.jobId !== job.id) continue;
    playable.jobStatus = job.status;
    if (status === 'ready') {
      playable.readyJobId = job.id;
      job.result = { encodings: [{ width: 640, height: 360, tag: '360p' }], runtime: title.metadata.runtime };
    }
  }
  return state;
}

function withSeries(state: DemoState, title: Title) {
  return { ...title, seriesIds: state.series.filter((group) => group.titleIds?.includes(title.id)).map((group) => group.id) };
}

function publishPlayable(playable: Playable, publish: boolean) {
  if (publish) requireState(playable.readyJobId || playable.legacyReady, 'A ready encode is required before publishing.');
  playable.publishedJobId = publish ? playable.readyJobId : undefined;
  playable.legacyPublished = publish && !playable.readyJobId && playable.legacyReady;
}

function handle(state: DemoState, command: Command) {
  const getTitle = (titleId: string) => requireItem(state.titles.find((item) => item.id === titleId), 'Title');
  const getSeries = (seriesId: string) => requireItem(state.series.find((item) => item.id === seriesId), 'Series');
  const getJob = (jobId: string) => requireItem(state.jobs.find((item) => item.id === jobId), 'Job');
  const getUpload = (uploadId: string) => requireItem(state.uploads.find((item) => item.id === uploadId), 'Upload');

  switch (command.operation) {
    case 'titles':
      return state.titles.map((title) => withSeries(state, title));
    case 'title':
      return withSeries(state, getTitle(command.input.id));
    case 'createTitle': {
      const { name, kind, slug } = command.input;
      validateSlug(slug);
      requireState(!state.titles.some((title) => title.slug === slug), 'This title slug is already in use.');
      const title: Title = {
        id: id(), slug, name, kind, metadata: {}, addedAt: now(), seriesIds: [], seasons: [],
        playables: kind === 'series' ? [] : [{ id: id() }],
      };
      state.titles.unshift(title);
      return title;
    }
    case 'saveTitle': {
      const title = getTitle(command.input.id);
      const { name, ...fields } = command.input.fields;
      title.name = name;
      title.metadata = Object.fromEntries(Object.entries({ ...title.metadata, ...fields }).filter(([, value]) => value != null));
      for (const job of state.jobs.filter((item) => item.titleId === title.id)) job.titleName = name;
      return;
    }
    case 'setTitleSeries': {
      const title = getTitle(command.input.id);
      command.input.seriesIds.forEach(getSeries);
      for (const group of state.series) {
        const ids = group.titleIds ?? [];
        group.titleIds = command.input.seriesIds.includes(group.id)
          ? ids.includes(title.id) ? ids : [...ids, title.id]
          : ids.filter((entry) => entry !== title.id);
      }
      return;
    }
    case 'publishTitle': {
      const title = getTitle(command.input.id);
      if (command.input.publish) {
        if (title.kind === 'series') {
          requireState(title.playables.some((item) => item.publishedJobId || item.legacyPublished),
            'Publish at least one episode before publishing the TV show.');
        } else publishPlayable(requireItem(title.playables[0], 'Video'), true);
        title.publishedAt ??= now();
      } else title.publishedAt = undefined;
      return;
    }
    case 'createSeason': {
      const title = getTitle(command.input.titleId);
      const number = command.input.number;
      requireState(!title.seasons.some((item) => item.number === number), 'This season number is already in use.');
      const season = { id: id(), number };
      title.seasons.push(season);
      title.seasons.sort((a, b) => a.number - b.number);
      return season;
    }
    case 'createEpisode': {
      const { titleId, seasonId, fields } = command.input;
      const title = getTitle(titleId);
      requireItem(title.seasons.find((item) => item.id === seasonId), 'Season');
      requireState(!title.playables.some((item) => item.seasonId === seasonId && item.episodeNumber === fields.number),
        'This episode number is already in use.');
      const item: Playable = { id: id(), episodeId: id(), seasonId, episodeNumber: fields.number, name: fields.name, synopsis: fields.synopsis };
      title.playables.push(item);
      return item;
    }
    case 'saveEpisode': {
      const { titleId, id: episodeId, fields } = command.input;
      const episode = requireItem(getTitle(titleId).playables.find((item) => item.episodeId === episodeId), 'Episode');
      Object.assign(episode, fields);
      for (const job of state.jobs.filter((item) => item.episodeId === episodeId)) job.episodeName = fields.name;
      return;
    }
    case 'publishEpisode': {
      const { titleId, id: episodeId, publish } = command.input;
      const title = getTitle(titleId);
      const episode = requireItem(title.playables.find((item) => item.episodeId === episodeId), 'Episode');
      publishPlayable(episode, publish);
      if (!publish && !title.playables.some((item) => item.publishedJobId || item.legacyPublished)) title.publishedAt = undefined;
      return;
    }
    case 'series':
      return state.series;
    case 'seriesDetail':
      return getSeries(command.input.id);
    case 'createSeries': {
      const { slug, name, description, artwork } = command.input;
      validateSlug(slug);
      requireState(!state.series.some((group) => group.slug === slug), 'This series slug is already in use.');
      const group = { id: id(), slug, name, description, artwork: artwork ?? undefined, titleIds: [] };
      state.series.unshift(group);
      return group;
    }
    case 'saveSeries': {
      const { fields } = command.input;
      Object.assign(getSeries(command.input.id), { ...fields, artwork: fields.artwork ?? undefined });
      return;
    }
    case 'orderSeries':
      getSeries(command.input.id).titleIds = [...new Set(command.input.titleIds)];
      return;
    case 'jobs':
      return { items: [...state.jobs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), coverage: 'all' };
    case 'job':
      return getJob(command.input.id);
    case 'retryJob': {
      const job = getJob(command.input.id);
      const { playable } = media(state, job.playableId);
      requireState(job.status === 'failed', 'Only failed jobs can be retried.');
      requireState(!['queued', 'running'].includes(playable.jobStatus ?? ''), 'This video already has an active job.');
      Object.assign(job, { status: 'queued', progress: 0, error: undefined, attempts: 0, createdAt: now(), updatedAt: now(), duration: undefined });
      Object.assign(playable, { jobId: job.id, jobStatus: 'queued' });
      return job;
    }
    case 'createUpload': {
      media(state, command.input.playableId);
      const upload = { id: id(), ...command.input, expiresAt: new Date(Date.now() + 7200000).toISOString() };
      state.uploads.push(upload);
      return upload;
    }
    case 'renewUpload': {
      const upload = getUpload(command.input.id);
      requireState(!upload.jobId, 'This upload is already complete.');
      upload.expiresAt = new Date(Date.now() + 7200000).toISOString();
      return upload;
    }
    case 'completeUpload': {
      const upload = getUpload(command.input.id);
      if (upload.jobId) return getJob(upload.jobId);
      const { title, playable } = media(state, upload.playableId);
      requireState(!['queued', 'running'].includes(playable.jobStatus ?? ''), 'This video already has an active job.');
      const job: Job = {
        id: id(), titleId: title.id, titleName: title.name, playableId: playable.id, episodeId: playable.episodeId,
        episodeName: playable.name, filename: upload.filename, uploadId: upload.id, status: 'queued', progress: 0,
        attempts: 0, createdAt: now(), updatedAt: now(),
      };
      upload.jobId = job.id;
      Object.assign(playable, { jobId: job.id, jobStatus: 'queued' });
      state.jobs.unshift(job);
      return job;
    }
    case 'preview': {
      const { playableId, titleId, version, jobId } = command.input;
      const { title, playable } = media(state, playableId);
      requireState(title.id === titleId, 'This video is associated with another title.');
      const selected = version === 'live' ? playable.publishedJobId : jobId || playable.readyJobId;
      const job = selected ? getJob(selected) : undefined;
      requireState(job && job.status === 'ready' && job.playableId === playableId, 'This video is not ready to preview.');
      return { url: '/demo/manifest.mpd', encodings: job?.result?.encodings, runtime: job?.result?.runtime, isSample: true };
    }
  }
}

export const demoRequest: StudioRequest = async (operation, input) => {
  const state = read();
  const result = handle(state, { operation, input } as Command);
  localStorage.setItem(storageKey, JSON.stringify(state));
  return result as never;
};
