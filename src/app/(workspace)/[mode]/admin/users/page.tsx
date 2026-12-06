import Link from 'next/link';
import { Search, UserRound } from 'lucide-react';
import { notFound } from 'next/navigation';
import { Button, ButtonLink } from '@/components/ui/button';
import { Empty, Notice } from '@/components/ui/feedback';
import { PageHeading } from '@/components/ui/heading';
import { adminSession, listAccounts } from '@/features/admin/data';
import { clientNames, type Account } from '@/features/admin/contracts';

const usersHref = '/live/admin/users';
const filterKeys = ['q', 'role', 'status', 'client', 'offset'] as const;

function AccountBadges({ account }: { account: Account }) {
  return <div className="cluster">
    <span className={`status status-${account.role === 'admin' ? 'active' : 'quiet'}`}>{account.role === 'admin' ? 'Admin' : 'User'}</span>
    <span className={`status status-${account.status === 'active' ? 'success' : 'danger'}`}>{account.status === 'active' ? 'Active' : 'Disabled'}</span>
  </div>;
}

export default async function Users({ params, searchParams }: {
  params: Promise<{ mode: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if ((await params).mode !== 'live') notFound();
  const session = await adminSession();
  const search = await searchParams;
  const query = new URLSearchParams();
  for (const key of filterKeys) {
    const value = search[key];
    if (typeof value === 'string' && value) query.set(key, value);
  }
  const heading = <PageHeading title="Users" description="Manage ReelTone accounts and their application access." />;
  let page;
  try { page = await listAccounts(session.accessToken, query); }
  catch (error) {
    return <>{heading}<Notice>{error instanceof Error ? error.message : 'Could not load users.'}</Notice>
      <ButtonLink href={usersHref} variant="secondary">Back to users</ButtonLink></>;
  }
  const offset = Number(query.get('offset') || 0);
  const pageUrl = (value: number) => {
    const next = new URLSearchParams(query);
    value ? next.set('offset', String(value)) : next.delete('offset');
    return next.size ? `${usersHref}?${next}` : usersHref;
  };
  return <>{heading}
    <section className="panel catalog" aria-label="User accounts">
      <form action={usersHref} className="table-toolbar">
        <label className="search-field"><Search size={18} aria-hidden /><span className="sr-only">Search users</span>
          <input type="search" name="q" defaultValue={query.get('q') ?? ''} maxLength={254} placeholder="Search by name or email" />
        </label>
        <div className="filters">
          <label className="select-wrap"><span className="sr-only">Role</span>
            <select name="role" defaultValue={query.get('role') ?? ''}><option value="">All roles</option><option value="user">Users</option><option value="admin">Admins</option></select>
          </label>
          <label className="select-wrap"><span className="sr-only">Status</span>
            <select name="status" defaultValue={query.get('status') ?? ''}><option value="">All statuses</option><option value="active">Active</option><option value="disabled">Disabled</option></select>
          </label>
          <label className="select-wrap"><span className="sr-only">Application access</span>
            <select name="client" defaultValue={query.get('client') ?? ''}><option value="">All applications</option>
              {page.applications.map(app => <option value={app} key={app}>{clientNames[app]}</option>)}</select>
          </label>
          <Button type="submit" variant="secondary">Apply filters</Button>
          {query.size > 0 && <ButtonLink href={usersHref} variant="quiet">Clear</ButtonLink>}
        </div>
      </form>
      {page.users.length === 0 ? <Empty title="No users found">Try a different name, email, or filter.</Empty> : <>
        <div className="catalog-mobile">{page.users.map(account => <article key={account.id}>
          <Link className="record-link" href={`${usersHref}/${account.id}`}><span><strong>{account.username}</strong><small>{account.email ?? 'No primary email'}</small></span></Link>
          <AccountBadges account={account} />
          <div className="cluster">{account.clients.map(client => <span key={client.application} className="status status-quiet">
            {clientNames[client.application].replace('ReelTone ', '')} · {client.allowed ? 'Allowed' : 'Blocked'}
          </span>)}</div>
        </article>)}</div>
        <div className="table-scroll catalog-desktop"><table className="data-table">
          <thead><tr><th>Account</th><th>Role and status</th>{page.applications.map(app => <th key={app}>{clientNames[app].replace('ReelTone ', '')}</th>)}</tr></thead>
          <tbody>{page.users.map(account => <tr key={account.id}>
            <td><Link className="record-link" href={`${usersHref}/${account.id}`}>
              <span className="admin-avatar"><UserRound size={17} aria-hidden /></span>
              <span><strong>{account.username}</strong><small>{account.email ?? 'No primary email'}</small></span>
            </Link></td>
            <td><AccountBadges account={account} /></td>
            {page.applications.map(app => <td key={app}>
              {account.clients.find(client => client.application === app)?.allowed ? 'Allowed' : 'Blocked'}
            </td>)}
          </tr>)}</tbody>
        </table></div>
      </>}
      <div className="table-footer split-heading">
        <span>{page.users.length ? `${offset + 1}–${offset + page.users.length}` : '0'} users</span>
        <div className="cluster">
          {offset > 0 && <ButtonLink href={pageUrl(Math.max(0, offset - 25))} variant="secondary">Previous</ButtonLink>}
          {page.nextOffset !== null && <ButtonLink href={pageUrl(page.nextOffset)} variant="secondary">Next</ButtonLink>}
        </div>
      </div>
    </section>
  </>;
}
