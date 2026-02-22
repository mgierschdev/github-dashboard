import { getDashboardData } from './src/lib/git-scanner';
import path from 'path';

async function main() {
  const data = await getDashboardData(path.join(process.env.HOME || '', 'Code'));
  console.log('Projects:', data.projects.map(p => ({
    name: p.name,
    commits: p.commits,
    langs: p.languages
  })));
}

main().catch(console.error);
