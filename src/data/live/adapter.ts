import 'server-only';
import { cache } from 'react';
import {
  StudioError, type Command, type Encoding, type Job, type JobStatus, type Metadata, type Playable, type Season, type Series, type Title,
} from '../contracts';
import { liveConfig } from '@/server/auth/config';

type TitleRow = {
  id: string; slug: string; name: string; kind: Title['kind']; metadata: Metadata; added_at: string; published_at?: string;
  playableId?: string; series?: { id: string }[]; seasons?: Season[]; playables?: PlayableRow[];
};
type PlayableRow = {
  id: string; season_id?: string; episode_id?: string; episode_number?: number; name?: string; synopsis?: string;
  ready_job_id?: string; published_job_id?: string; job_id?: string; job_status?: JobStatus;
  legacy_ready?: boolean; legacy_published?: boolean;
};
type GroupRow = Omit<Series, 'titleIds'> & { titles?: { id: string }[] };
const studio = '/api/studio';

function id(value: unknown) {
  if (typeof value !== 'string' || !/^[\w-]{1,120}$/.test(value)) throw new StudioError('Invalid record identifier.', 400);
  return encodeURIComponent(value);
}

function playable(row: PlayableRow): Playable {
  return {
    id: row.id, seasonId: row.season_id, episodeId: row.episode_id, episodeNumber: row.episode_number,
    name: row.name, synopsis: row.synopsis, readyJobId: row.ready_job_id, publishedJobId: row.published_job_id,
    jobId: row.job_id, jobStatus: row.job_status, legacyReady: row.legacy_ready, legacyPublished: row.legacy_published,
  };
}

function title(row: TitleRow): Title {
  return {
    id: row.id, name: row.name, slug: row.slug, kind: row.kind, metadata: row.metadata,
    addedAt: row.added_at, publishedAt: row.published_at, seriesIds: row.series?.map((group) => group.id) ?? [],
    seasons: row.seasons ?? [], playables: row.playables?.map(playable) ?? (row.playableId ? [{ id: row.playableId }] : []),
  };
}

function group(row: GroupRow): Series {
  return { id: row.id, name: row.name, slug: row.slug, description: row.description, artwork: row.artwork,
    titleIds: row.titles?.map((item) => item.id) };
}

export async function request<T>(token: string, path: string, method = 'GET', body?: unknown): Promise<T> {
  const config = liveConfig();
  if (!config) throw new StudioError('Configure ReelTone Server and Studio sign-in to use Live mode.', 503);
  let response: Response;
  try {
    response = await fetch(new URL(path, config.api), {
      method, headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new StudioError('ReelTone Server could not be reached. Try again in a moment.', 503);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof payload?.message === 'string' ? payload.message : 'ReelTone Server could not complete this request.';
    throw new StudioError(message, response.status);
  }
  return payload as T;
}

export const verifyEditor = cache(async (token: string) => {
  try { return await request<{ role: 'user' | 'admin' }>(token, studio + '/access'); }
  catch (error) {
    if (!(error instanceof StudioError) || error.status !== 404) throw error;
    await request<TitleRow[]>(token, studio + '/titles');
    return { role: 'user' } as const;
  }
});

async function batches<T, R>(items: T[], run: (item: T) => Promise<R>) {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += 6) {
    results.push(...await Promise.all(items.slice(start, start + 6).map(run)));
  }
  return results;
}

async function associatedJob(token: string, found: Title, item: Playable) {
  if (!item.jobId) return [];
  const job = await request<Job>(token, studio + `/jobs/${id(item.jobId)}`);
  return [{ ...job, titleId: found.id, titleName: found.name, episodeId: item.episodeId, episodeName: item.name }];
}

function readyUrl(path: string | undefined) {
  const configured = process.env.STUDIO_PLAYBACK_BASE_URL;
  if (!path || !configured || !path.split('/').every((part) => /^[\w.-]+$/.test(part) && part !== '.' && part !== '..')) {
    throw new StudioError('Preview is unavailable for this encode. The playback location has not been configured.', 409);
  }
  const base = new URL(configured);
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
    throw new StudioError('The preview playback location is invalid.', 503);
  }
  return `${base.href.replace(/\/+$/, '')}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

export async function liveRequest(token: string, command: Command): Promise<unknown> {
  const api = <T>(path: string, method = 'GET', body?: unknown) => request<T>(token, studio + path, method, body);
  const getTitle = async (key: string) => title(await api<TitleRow>(`/titles/${id(key)}`));
  switch (command.operation) {
    case 'titles':
      return (await api<TitleRow[]>('/titles')).map(title);
    case 'title':
      return getTitle(command.input.id);
    case 'createTitle':
      return title(await api<TitleRow>('/titles', 'POST', command.input));
    case 'saveTitle': {
      const { thumbnail, titleArt, ...fields } = command.input.fields;
      return api(`/titles/${id(command.input.id)}`, 'PATCH', fields);
    }
    case 'setTitleSeries': {
      const current = await getTitle(command.input.id);
      const selected = new Set(command.input.seriesIds);
      const old = new Set(current.seriesIds);
      const changes = [...new Set([...selected, ...old])].filter((key) => selected.has(key) !== old.has(key));
      for (const key of changes) {
        const details = group(await api<GroupRow>(`/series/${id(key)}`));
        const members = details.titleIds ?? [];
        await api(`/series/${id(key)}/titles`, 'PUT', {
          titleIds: selected.has(key) ? [...new Set([...members, current.id])] : members.filter((member) => member !== current.id),
        });
      }
      return;
    }
    case 'publishTitle':
      return api(`/titles/${id(command.input.id)}/${command.input.publish ? 'publish' : 'unpublish'}`, 'POST');
    case 'createSeason':
      return api(`/titles/${id(command.input.titleId)}/seasons`, 'POST', { number: command.input.number });
    case 'createEpisode': {
      const result = await api<{ id: string; playableId: string }>(
        `/seasons/${id(command.input.seasonId)}/episodes`, 'POST', command.input.fields,
      );
      return { id: result.playableId, episodeId: result.id, seasonId: command.input.seasonId,
        episodeNumber: command.input.fields.number, name: command.input.fields.name, synopsis: command.input.fields.synopsis };
    }
    case 'saveEpisode':
      return api(`/episodes/${id(command.input.id)}`, 'PATCH', command.input.fields);
    case 'publishEpisode':
      return api(`/episodes/${id(command.input.id)}/${command.input.publish ? 'publish' : 'unpublish'}`, 'POST');
    case 'series':
      return (await api<GroupRow[]>('/series')).map(group);
    case 'seriesDetail':
      return group(await api<GroupRow>(`/series/${id(command.input.id)}`));
    case 'createSeries':
      return group(await api<GroupRow>('/series', 'POST', command.input));
    case 'saveSeries':
      return api(`/series/${id(command.input.id)}`, 'PATCH', command.input.fields);
    case 'orderSeries':
      return api(`/series/${id(command.input.id)}/titles`, 'PUT', { titleIds: command.input.titleIds });
    case 'jobs': {
      const entries = await api<TitleRow[]>('/titles');
      const identified = await batches(entries.slice(0, 50), (item) => getTitle(item.id));
      const sources = identified.flatMap((item) => item.playables.filter((entry) => entry.jobId).map((entry) => ({ item, entry })));
      const jobs = (await batches(sources, ({ item, entry }) => associatedJob(token, item, entry))).flat();
      return { items: jobs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), coverage: 'latest' };
    }
    case 'job':
      return api(`/jobs/${id(command.input.id)}`);
    case 'retryJob':
      return api(`/jobs/${id(command.input.id)}/retry`, 'POST');
    case 'createUpload':
      return api(`/playables/${id(command.input.playableId)}/uploads`, 'POST', {
        filename: command.input.filename, byteLength: command.input.byteLength,
      });
    case 'renewUpload':
      return api(`/uploads/${id(command.input.id)}/renew`, 'POST');
    case 'completeUpload':
      return api(`/uploads/${id(command.input.id)}/complete`, 'POST');
    case 'preview': {
      const { titleId, playableId, version, jobId } = command.input;
      const found = await getTitle(titleId);
      const media = found.playables.find((item) => item.id === playableId);
      if (!media) throw new StudioError('This video could not be found.', 404);
      if (version === 'live') {
        const result = await request<{ manifestUrl?: string; encodings?: Encoding[]; runtime?: number }>(
          token, `/api/stream/videos/${id(playableId)}`,
        );
        if (!result.manifestUrl) throw new StudioError('This published video has no playback URL.', 409);
        return { url: result.manifestUrl, encodings: result.encodings, runtime: result.runtime };
      }
      const selected = jobId || media.readyJobId;
      if (!selected) throw new StudioError('This video is still waiting for a previewable encode.', 409);
      const job = await api<Job>(`/jobs/${id(selected)}`);
      if (job.playableId !== playableId || job.status !== 'ready') throw new StudioError('This encode is not ready to preview.', 409);
      return { url: readyUrl(job.result?.manifestPath), encodings: job.result?.encodings, runtime: job.result?.runtime };
    }
    default:
      throw new StudioError('Unknown Studio operation.', 400);
  }
}
