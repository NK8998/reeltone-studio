import { EpisodeEditor } from '@/features/episodes/episode-editor';

export const metadata = { title: 'Episode editor' };

export default async function Page({ params }: { params: Promise<{ titleId: string; episodeId: string }> }) {
  const { titleId, episodeId } = await params;
  return <EpisodeEditor titleId={titleId} episodeId={episodeId} />;
}
