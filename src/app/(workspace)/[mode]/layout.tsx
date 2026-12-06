import { notFound, redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { WorkspaceShell } from '@/components/shell/workspace-shell';
import { AccessScreen } from '@/components/shell/access-screen';
import { StudioError, isMode, type Editor } from '@/data/contracts';
import { verifyEditor } from '@/data/live/adapter';
import { WorkspaceProvider } from '@/data/workspace';
import { liveConfig, streamUrl } from '@/server/auth/config';
import { getSession } from '@/server/auth/session';

export default async function ModeLayout({ children, params }: { children: ReactNode; params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  let editor: Editor = { name: 'Demo Editor' };
  if (mode === 'live') {
    if (!liveConfig()) return <AccessScreen mode="unavailable" streamUrl={streamUrl()} />;
    const session = await getSession();
    if (!session) redirect('/sign-in');
    try {
      const { role } = await verifyEditor(session.accessToken);
      editor = { ...session.editor, role };
    } catch (error) {
      if (error instanceof StudioError && error.status === 403) redirect('/access-denied');
      if (error instanceof StudioError && error.status === 401) redirect('/sign-in?error=expired');
      return <AccessScreen mode="unavailable" streamUrl={streamUrl()} configured
        error={error instanceof StudioError ? error.message : 'ReelTone Server is unavailable.'} />;
    }
  }
  return <WorkspaceProvider key={mode} mode={mode} editor={editor} streamUrl={streamUrl()}>
    <WorkspaceShell>{children}</WorkspaceShell>
  </WorkspaceProvider>;
}
