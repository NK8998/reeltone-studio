import type { Mode, Playable, Title } from '@/data/contracts';

export function titleHref(mode: Mode, title: Title) {
  return `/${mode}/titles/${title.id}`;
}

export function editorHref(mode: Mode, title: Title, item: Playable) {
  return titleHref(mode, title) + (item.episodeId ? `/episodes/${item.episodeId}` : '?tab=video');
}

export function mediaHref(mode: Mode, title: Title, item: Playable, action: 'upload' | 'preview', version?: 'live' | 'ready', jobId?: string) {
  const query = new URLSearchParams({ title: title.id, ...(version ? { version } : {}), ...(jobId ? { job: jobId } : {}) });
  return `/${mode}/media/${item.id}/${action}?${query}`;
}
