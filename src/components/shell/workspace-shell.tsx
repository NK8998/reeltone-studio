'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, Clapperboard, LibraryBig, ListChecks, ExternalLink, ChevronsUpDown, Menu, X, LogOut, Radio, FlaskConical, Users } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useStudio } from '@/data/workspace';
import { Brand } from './brand';

const sections = [
  { segment: 'titles', label: 'Titles', icon: Clapperboard },
  { segment: 'series', label: 'Series', icon: LibraryBig },
  { segment: 'jobs', label: 'Jobs', icon: ListChecks },
] as const;

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { mode, editor, streamUrl } = useStudio();
  const pathname = usePathname();
  const segment = pathname.split('/')[2] ?? 'titles';
  const current = sections.find((section) => section.segment === segment) ?? sections[0];
  const [menu, setMenu] = useState(false);
  return <div className="workspace">
    <a className="skip-link" href="#workspace-content">Skip to content</a>
    {menu && <button type="button" className="drawer-overlay" onClick={() => setMenu(false)} aria-label="Close navigation" />}
    <aside id="studio-navigation" className={`sidebar ${menu ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand">
        <Brand href={`/${mode}/titles`} />
        <button className="mobile-close icon-button button button-quiet" type="button" aria-label="Close navigation" onClick={() => setMenu(false)}><X size={20} /></button>
      </div>
      <nav aria-label="Studio navigation" className="side-nav">
        {sections.map(({ segment, label, icon: Icon }) => (
          <Link key={segment} href={`/${mode}/${segment}`} aria-current={current.segment === segment ? 'page' : undefined}
            onClick={() => setMenu(false)}><Icon size={19} strokeWidth={1.8} />{label}</Link>
        ))}
      </nav>
      <div className="sidebar-footer">
        <a href={streamUrl} target="_blank" rel="noreferrer" className="stream-link">Open ReelTone Stream <ExternalLink size={15} /></a>
        <details className="account-menu">
          <summary>
            <span className="avatar">{editor.avatar
              ? <img src={editor.avatar} alt="" referrerPolicy="no-referrer" />
              : editor.name.split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('')}</span>
            <span className="account-label"><strong>{editor.name}</strong><small>{editor.role === 'admin' ? 'Administrator' : 'Studio Editor'}</small></span>
            <ChevronsUpDown size={16} className="account-toggle" />
          </summary>
          <div className="account-dropdown">
            {mode === 'live' && editor.role === 'admin' && <Link href="/live/admin/users" className="button button-quiet"><Users size={16} /> Manage users</Link>}
            {mode === 'live' ? <>
              <a href="/api/auth/login" className="button button-quiet"><ArrowLeftRight size={16} aria-hidden="true" /> Switch account</a>
              <form action="/api/auth/logout" method="post">
                <button className="button button-quiet" type="submit"><LogOut size={16} /> Sign out</button>
              </form>
            </> : <Link href="/sign-in" className="button button-quiet"><LogOut size={16} /> Exit Demo</Link>}
          </div>
        </details>
      </div>
    </aside>
    <div className="workspace-body">
      <header className="topbar">
        <button className="mobile-menu icon-button button button-quiet" type="button" aria-label="Open navigation"
          aria-expanded={menu} aria-controls="studio-navigation" onClick={() => setMenu(true)}><Menu size={21} /></button>
        {pathname.split('/').length > 3 && <span className="workspace-label">{segment === 'admin' ? 'Users' : current.label}</span>}
        <div className="mode-controls">
          {mode === 'demo' && <span className="demo-indicator"><span aria-hidden /> Demo mode</span>}
          <nav className="mode-switch" aria-label="Workspace mode">
            {mode === 'live' ? <span aria-current="true"><Radio size={15} /> Live</span>
              : <Link href={`/live/${current.segment}`} prefetch={false}><Radio size={15} /> Live</Link>}
            {mode === 'demo' ? <span aria-current="true"><FlaskConical size={14} /> Demo</span>
              : <Link href={`/demo/${current.segment}`}><FlaskConical size={14} /> Demo</Link>}
          </nav>
        </div>
      </header>
      <main id="workspace-content" className="workspace-content">{children}</main>
    </div>
  </div>;
}
