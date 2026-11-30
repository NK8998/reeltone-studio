import { notFound, redirect } from 'next/navigation';
import { isMode } from '@/data/contracts';

export default async function WorkspaceHome({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  redirect(`/${mode}/titles`);
}
