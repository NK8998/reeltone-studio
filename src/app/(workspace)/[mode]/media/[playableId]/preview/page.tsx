import { PreviewWorkspace } from '@/features/playback/preview-workspace';

export const metadata = { title: 'Video preview' };

export default async function Page({ params, searchParams }: { params: Promise<{ playableId: string }>; searchParams: Promise<{ title?: string; version?: string; job?: string }> }) {
  const { playableId } = await params;
  const { title, version, job } = await searchParams;
  return <PreviewWorkspace playableId={playableId} titleId={title} version={version === 'live' ? 'live' : 'ready'} jobId={job} />;
}
