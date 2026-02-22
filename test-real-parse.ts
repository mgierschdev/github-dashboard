import { getDashboardData } from './src/lib/git-scanner';
import path from 'path';

async function main() {
  const data = await getDashboardData(path.join(process.env.HOME || '', 'Code'));

  const rag = data.projects.find(p => p.name === 'local-rag');
  if (rag) {
    console.log('Local RAG data:');
    console.log('Commits length:', rag.commits);
    console.log('Languages:', rag.languages);
  }

  console.log('Global Stats:');
  console.log('Added:', data.totalLinesAdded);
  console.log('Deleted:', data.totalLinesDeleted);
  console.log('Dates:', Object.keys(data.activityByDate).length);
  const firstDate = Object.keys(data.activityByDate)[0];
  if (firstDate) {
    console.log('First Date Date:', firstDate, data.activityByDate[firstDate]);
  }
}

main().catch(console.error);
