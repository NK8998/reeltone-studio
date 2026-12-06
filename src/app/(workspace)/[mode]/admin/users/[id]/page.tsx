import { notFound } from 'next/navigation';
import { Breadcrumbs, PageHeading } from '@/components/ui/heading';
import { Notice } from '@/components/ui/feedback';
import { StudioError } from '@/data/contracts';
import { accountRequest, adminSession } from '@/features/admin/data';
import { AccountForm } from '@/features/admin/account-form';

export default async function User({ params }: { params: Promise<{ mode: string; id: string }> }) {
  const { mode, id } = await params;
  if (mode !== 'live') notFound();
  const session = await adminSession();
  try {
    const account = await accountRequest(session.accessToken, id);
    return <><Breadcrumbs items={[{ label: 'Users', href: '/live/admin/users' }, { label: account.username }]} />
      <PageHeading title={account.username} description={account.email ?? 'No primary email'} />
      <AccountForm key={account.id + ':' + account.version} account={account} /></>;
  } catch (error) {
    if (error instanceof StudioError && [400, 404].includes(error.status)) notFound();
    return <><Breadcrumbs items={[{ label: 'Users', href: '/live/admin/users' }, { label: 'Account' }]} />
      <Notice>{error instanceof Error ? error.message : 'Could not load this user.'}</Notice></>;
  }
}
