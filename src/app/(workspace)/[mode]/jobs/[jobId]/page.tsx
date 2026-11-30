import { JobDetail } from '@/features/jobs/job-detail';

export const metadata = { title: 'Job details' };

export default async function Page({ params, searchParams }: { params: Promise<{ jobId: string }>; searchParams: Promise<{ title?: string }> }) {
  const { jobId } = await params;
  const { title } = await searchParams;
  return <JobDetail id={jobId} titleId={title} />;
}
