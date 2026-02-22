import { getDashboardData } from '@/lib/github-api';
import { DashboardClient } from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// This is a Server Component that fetches data directly
export default async function Home() {
  const data = await getDashboardData();
  return <DashboardClient data={data} />;
}
