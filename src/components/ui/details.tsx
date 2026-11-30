import { Film } from 'lucide-react';
import type { ReactNode } from 'react';

export function Thumbnail({ src, className = '' }: { src?: string; className?: string }) {
  const image = src && (/^\/(?!\/)/.test(src) || src.startsWith('https://') || /^data:image\/(jpeg|png|webp|avif|gif);base64,/.test(src))
    ? src : undefined;
  return <span className={`thumbnail ${className}`}>
    {image ? <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Film size={19} aria-hidden />}
  </span>;
}

export function Status({ children }: { children: string }) {
  const tone = /failed|withdrawn/i.test(children) ? 'danger' : /processing|running|uploading/i.test(children) ? 'active'
    : /ready|published|complete/i.test(children) ? 'success' : 'quiet';
  return <span className={`status status-${tone}`}><span className="status-dot" aria-hidden />{children}</span>;
}

export function Progress({ value, label }: { value?: number; label: string }) {
  return <progress className="progress" max={100} value={value} aria-label={label} />;
}

export function Field({ label, children, note }: { label: string; children: ReactNode; note?: string }) {
  return <label className="field"><span>{label}</span>{children}{note && <small>{note}</small>}</label>;
}

export const shortDate = (value?: string) => value ? new Intl.DateTimeFormat('en', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
}).format(new Date(value)) : '—';

export const longDate = (value?: string) => value ? new Intl.DateTimeFormat('en', {
  month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
}).format(new Date(value)) : '—';
