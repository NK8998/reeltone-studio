'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Save } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/details';
import { Notice } from '@/components/ui/feedback';
import { useUnsaved } from '@/components/ui/unsaved';
import { useAction, useStudio } from '@/data/workspace';
import { clientNames, type AccessPolicy, type Account, type AccountRole, type AccountStatus, type Application } from './contracts';

export function AccountForm({ account }: { account: Account }) {
  const router = useRouter();
  const { notify } = useStudio();
  const action = useAction();
  const [role, setRole] = useState(account.role);
  const [status, setStatus] = useState(account.status);
  const [policies, setPolicies] = useState(() => Object.fromEntries(account.clients.map(client => [client.application, client.policy])) as Record<Application, AccessPolicy>);
  const [confirming, setConfirming] = useState(false);
  const [saved, setSaved] = useState(false);
  const clients = Object.fromEntries(account.clients.filter(client => policies[client.application] !== client.policy)
    .map(client => [client.application, policies[client.application]]));
  const dirty = !saved && (role !== account.role || status !== account.status || Object.keys(clients).length > 0);
  useUnsaved(dirty);

  async function save() {
    setConfirming(false);
    await action.run(async () => {
      const response = await fetch('/api/studio/admin/users/' + account.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: account.version, role, status, clients }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Could not save account access.');
      setSaved(true);
      notify('Account access saved.');
      router.refresh();
    });
  }

  return <>
    <form className="panel form-panel narrow-panel" onSubmit={event => { event.preventDefault(); if (dirty) setConfirming(true); }}>
      <div className="section-heading">
        <h2>Account access</h2>
        <p>{account.verified ? 'Verified email address' : 'Email verification pending'}</p>
      </div>
      <Notice>{action.error}</Notice>
      <div className="field-grid">
        <Field label="Role"><select value={role} onChange={event => setRole(event.target.value as AccountRole)}>
          <option value="user">User</option><option value="admin">Admin</option>
        </select></Field>
        <Field label="Status"><select value={status} onChange={event => setStatus(event.target.value as AccountStatus)}>
          <option value="active">Active</option><option value="disabled">Disabled</option>
        </select></Field>
      </div>
      <div className="section-heading"><h2>Applications</h2></div>
      <div className="field-stack">{account.clients.map(client => {
        const app = client.application;
        const adminStudio = role === 'admin' && app === 'studio';
        const policy = policies[app];
        const allowed = status === 'active' && (adminStudio || (policy === 'default' ? app !== 'studio' : policy === 'allow'));
        const note = status === 'disabled' ? 'Blocked while the account is disabled.'
          : adminStudio ? 'Included with the admin role.'
          : allowed ? 'This account can sign in.' : 'Sign-in is blocked.';
        return <Field key={app} label={clientNames[app]} note={note}>
          <select value={adminStudio ? 'role' : policy} disabled={adminStudio} onChange={event => {
            setPolicies(current => ({ ...current, [app]: event.target.value as AccessPolicy }));
          }}>
            {adminStudio && <option value="role">Allowed by role</option>}
            <option value="default">Default · {app === 'studio' ? 'Blocked' : 'Allowed'}</option>
            <option value="allow">Allow</option><option value="deny">Block</option>
          </select>
        </Field>;
      })}</div>
      <div className="form-actions">
        <span className="save-indicator" aria-live="polite">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <ButtonLink href="/live/admin/users" variant="quiet">Back to users</ButtonLink>
        <Button type="submit" disabled={!dirty || action.pending}><Save size={16} />{action.pending ? 'Saving…' : 'Save changes'}</Button>
      </div>
    </form>
    <Dialog open={confirming} onClose={() => setConfirming(false)} title={status === 'disabled' ? 'Disable account?' : 'Save account access?'}
      description={status === 'disabled' ? `${account.username} will be signed out of ReelTone apps.` : `Updated permissions for ${account.username} take effect immediately.`}
      footer={<><Button variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button>
        <Button variant={status === 'disabled' ? 'danger' : 'primary'} onClick={() => void save()}>Confirm</Button></>} />
  </>;
}
