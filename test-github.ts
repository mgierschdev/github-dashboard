import { getDashboardData } from './src/lib/github-api';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function main() {
    try {
        const data = await getDashboardData();
        console.log('Total Projects:', data.totalProjects);
        console.log('Total Commits:', data.totalCommits);
        console.log('Languages count:', Object.keys(data.languages).length);
        console.log('Activity days:', Object.keys(data.activityByDate).length);
        console.log('First 2 projects:', data.projects.slice(0, 2));
    } catch (error) {
        console.error('Test failed:', error);
    }
}

main();
