import { getDashboardData } from './src/lib/git-scanner';
import path from 'path';

async function main() {
  const data = await getDashboardData(path.join(process.env.HOME || '', 'Code'));
  console.log('Lines Added:', data.totalLinesAdded);
  console.log('Lines Deleted:', data.totalLinesDeleted);
  console.log('Languages:', Object.keys(data.languages).length);
  console.log('Activity keys:', Object.keys(data.activityByDate).length);
}

main().catch(console.error);
