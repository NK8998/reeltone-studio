import { UploadWorkspace } from '@/features/uploads/upload-workspace';

export const metadata = { title: 'Upload source video' };

export default async function Page({ params, searchParams }: { params: Promise<{ playableId: string }>; searchParams: Promise<{ title?: string }> }) {
  const { playableId } = await params;
  const { title } = await searchParams;
  return <UploadWorkspace playableId={playableId} titleId={title} />;
}
