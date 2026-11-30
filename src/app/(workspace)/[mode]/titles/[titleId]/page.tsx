import { TitleEditor } from '@/features/titles/title-editor';

export const metadata = { title: 'Title editor' };

export default async function Page({ params, searchParams }: { params: Promise<{ titleId: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { titleId } = await params;
  const { tab } = await searchParams;
  return <TitleEditor id={titleId} tab={tab} />;
}
