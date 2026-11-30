import type { JobStatus } from '@/data/contracts';

export const jobStatuses: JobStatus[] = ['queued', 'running', 'ready', 'failed'];
export const jobLabel: Record<JobStatus, string> = { queued: 'Queued', running: 'Running', ready: 'Ready', failed: 'Failed' };

export function jobError(value?: string) {
  return value?.replace(/(https?:\/\/[^?\s]+)\?[^\s]+/g, '$1').slice(0, 1000);
}
