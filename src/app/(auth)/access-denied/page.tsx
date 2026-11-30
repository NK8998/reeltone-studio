import { redirect } from 'next/navigation';
import { AccessScreen } from '@/components/shell/access-screen';
import { streamUrl } from '@/server/auth/config';
import { getSession } from '@/server/auth/session';

export const metadata = { title: 'Access denied' };

export default async function AccessDenied() {
  const session = await getSession();
  if (!session) redirect('/sign-in');
  return <AccessScreen mode="denied" editor={session.editor.name} configured streamUrl={streamUrl()} />;
}
