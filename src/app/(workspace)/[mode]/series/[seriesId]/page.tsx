import { SeriesEditor } from '@/features/series/series-editor';

export const metadata = { title: 'Series editor' };

export default async function Page({ params }: { params: Promise<{ seriesId: string }> }) {
  const { seriesId } = await params;
  return <SeriesEditor id={seriesId} />;
}
