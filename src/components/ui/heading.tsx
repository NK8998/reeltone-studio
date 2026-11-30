import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return <nav aria-label="Breadcrumb" className="breadcrumbs">
    <ol>{items.map(({ href, label }, index) => <li key={`${label}-${index}`}>
      {index > 0 && <ChevronRight size={14} aria-hidden />}
      {href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}
    </li>)}</ol>
  </nav>;
}

export function PageHeading({ title, description, actions, image, subtitle }: {
  title: string; description?: string; actions?: ReactNode; image?: ReactNode; subtitle?: ReactNode;
}) {
  return <header className="page-heading">
    <div className="heading-main">{image}
      <div><h1>{title}</h1>{description && <p>{description}</p>}{subtitle}</div>
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>;
}
