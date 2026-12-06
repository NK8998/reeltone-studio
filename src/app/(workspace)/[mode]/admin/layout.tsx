import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { adminSession } from '@/features/admin/data';

export default async function AdminLayout({ children, params }: { children: ReactNode; params: Promise<{ mode: string }> }) {
  if ((await params).mode !== 'live') notFound();
  await adminSession();
  return children;
}
