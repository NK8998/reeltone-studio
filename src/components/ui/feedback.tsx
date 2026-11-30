import { AlertCircle, Film } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './button';

export function Notice({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'info' | 'success' }) {
  if (!children) return null;
  return <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : undefined}><AlertCircle size={17} /> <div>{children}</div></div>;
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="loading-panel" role="status">
    <span className="sr-only">{label}</span>
    {Array.from({ length: 5 }, (_, index) => <div key={index} className="skeleton-line" />)}
  </div>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="empty-state">
    <span className="empty-icon"><Film size={23} /></span>
    <h2>{title}</h2>{children && <p>{children}</p>}{action}
  </div>;
}

export function LoadFailure({ message, retry }: { message: string; retry: () => void }) {
  return <div className="panel load-failure"><Notice>{message}</Notice><Button variant="secondary" onClick={retry}>Try again</Button></div>;
}
