import { GraphQLClient, gql } from 'graphql-request';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export interface ProjectStat {
    name: string;
    path: string; // Used as the URL now
    commits: number;
    linesAdded: number;
    linesDeleted: number;
    lastActive: string;
    description: string | null;
    languages: Record<string, number>;
    isPrivate: boolean;
    isArchived: boolean;
    stars: number;
    forks: number;
    recentCommits: { repoName: string; message: string; date: string; url: string; oid: string }[];
    activityByDate: Record<string, { insertions: number; deletions: number; commits: number }>;
}

export interface DashboardData {
    totalProjects: number;
    totalCommits: number;
    totalLinesAdded: number;
    totalLinesDeleted: number;
    totalStars: number;
    totalForks: number;
    recentCommits: { repoName: string; message: string; date: string; url: string; oid: string }[];
    activityByDate: Record<string, { insertions: number; deletions: number; commits: number }>;
    projects: ProjectStat[];
    languages: Record<string, number>;
    lastSynced: string;
}

const GET_USER_DATA = gql`
  query GetUserData($from1: DateTime!, $to1: DateTime!, $from2: DateTime!, $to2: DateTime!, $from3: DateTime!, $to3: DateTime!) {
    viewer {
      login
      repositories(first: 100, ownerAffiliations: OWNER, orderBy: {field: PUSHED_AT, direction: DESC}) {
        nodes {
          name
          url
          description
          isPrivate
          isArchived
          pushedAt
          languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
            edges {
              size
              node {
                name
              }
            }
          }
          stargazerCount
          forkCount
          defaultBranchRef {
            target {
              ... on Commit {
                history(first: 50) {
                  totalCount
                  nodes {
                    oid
                    messageHeadline
                    committedDate
                    commitUrl
                  }
                }
              }
            }
          }
        }
      }
      year1: contributionsCollection(from: $from1, to: $to1) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
      year2: contributionsCollection(from: $from2, to: $to2) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
      year3: contributionsCollection(from: $from3, to: $to3) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

const CACHE_FILE = path.join(process.cwd(), '.github-cache.json');

async function fetchRepoCodeFrequency(owner: string, repo: string, token: string): Promise<any[]> {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/stats/code_frequency`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/vnd.github.v3+json',
            'X-GitHub-Api-Version': '2022-11-28'
        }
    });

    if (res.status === 202) {
        // Background job started on GitHub side, let's wait a tiny bit and retry once
        await new Promise(r => setTimeout(r, 1000));
        const retryRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/stats/code_frequency`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (retryRes.ok) {
            const json = await retryRes.json();
            return Array.isArray(json) ? json : [];
        }
        return [];
    }

    if (res.ok) {
        const json = await res.json();
        return Array.isArray(json) ? json : [];
    }
    return [];
}

export async function getDashboardData(forceSync: boolean = false): Promise<DashboardData> {
    // Try to load from cache
    if (!forceSync) {
        try {
            const cached = await fs.readFile(CACHE_FILE, 'utf-8');
            if (cached) {
                return JSON.parse(cached);
            }
        } catch (e) {
            // cache doesn't exist, proceed to fetch
        }
    }

    const PAT = process.env.GITHUB_PAT || process.env.GITHUB_TOKEN;

    if (!PAT) {
        throw new Error('GITHUB_PAT environment variable is not set. Please add it to .env.local');
    }

    const client = new GraphQLClient('https://api.github.com/graphql', {
        headers: {
            authorization: `Bearer ${PAT}`,
        },
    });

    const now = new Date();
    const to1 = new Date(now).toISOString();
    const from1 = new Date(now.setFullYear(now.getFullYear() - 1)).toISOString();
    const to2 = from1;
    const from2 = new Date(now.setFullYear(now.getFullYear() - 1)).toISOString();
    const to3 = from2;
    const from3 = new Date(now.setFullYear(now.getFullYear() - 1)).toISOString();

    const data: any = await client.request(GET_USER_DATA, {
        from1, to1,
        from2, to2,
        from3, to3,
    });

    const viewer = data.viewer;
    const repos = viewer.repositories.nodes;

    const dashboard: DashboardData = {
        totalProjects: repos.length,
        totalCommits: 0,
        totalLinesAdded: 0,
        totalLinesDeleted: 0,
        totalStars: 0,
        totalForks: 0,
        recentCommits: [],
        activityByDate: {},
        projects: [],
        languages: {},
        lastSynced: new Date().toISOString()
    };

    // 1. Process Activity (Commits)
    const processYear = (yearData: any) => {
        if (!yearData) return;
        for (const week of yearData.contributionCalendar.weeks) {
            for (const day of week.contributionDays) {
                if (!dashboard.activityByDate[day.date]) {
                    dashboard.activityByDate[day.date] = { commits: 0, insertions: 0, deletions: 0 };
                }
                dashboard.activityByDate[day.date].commits += day.contributionCount;
            }
        }
    };
    processYear(viewer.year1);
    processYear(viewer.year2);
    processYear(viewer.year3);

    // 2. Process Repositories & Fetch Code Frequency (Batched to prevent limit/timeouts)
    const BATCH_SIZE = 5;
    for (let i = 0; i < repos.length; i += BATCH_SIZE) {
        const batch = repos.slice(i, i + BATCH_SIZE);

        await Promise.all(batch.map(async (repo: any) => {
            if (!repo) return;

            const repoLangs: Record<string, number> = {};
            if (repo.languages && repo.languages.edges) {
                for (const edge of repo.languages.edges) {
                    const langName = edge.node.name;
                    repoLangs[langName] = edge.size;
                    dashboard.languages[langName] = (dashboard.languages[langName] || 0) + edge.size;
                }
            }

            const commits = repo.defaultBranchRef?.target?.history?.totalCount || 0;
            const stars = repo.stargazerCount || 0;
            const forks = repo.forkCount || 0;

            dashboard.totalCommits += commits;
            dashboard.totalStars += stars;
            dashboard.totalForks += forks;

            const repoCommits: { repoName: string; message: string; date: string; url: string; oid: string }[] = [];

            // Add project immediately to array so we can reference it
            const projectRef: ProjectStat = {
                name: repo.name,
                path: repo.url,
                commits: commits,
                linesAdded: 0,
                linesDeleted: 0,
                stars: stars,
                forks: forks,
                recentCommits: repoCommits,
                lastActive: repo.pushedAt || new Date().toISOString(),
                description: repo.description || null,
                languages: repoLangs,
                isPrivate: repo.isPrivate,
                isArchived: repo.isArchived,
                activityByDate: {}
            };
            dashboard.projects.push(projectRef);

            if (repo.defaultBranchRef?.target?.history?.nodes) {
                const nodes = repo.defaultBranchRef.target.history.nodes;
                for (const node of nodes) {
                    const rc = {
                        repoName: repo.name,
                        message: node.messageHeadline,
                        date: node.committedDate,
                        url: node.commitUrl || `${repo.url}/commit/${node.oid}`,
                        oid: node.oid
                    };
                    dashboard.recentCommits.push(rc);
                    repoCommits.push(rc);

                    // Track commit dates directly from nodes so project charts are never fully empty
                    const d = new Date(node.committedDate).toISOString().split('T')[0];
                    if (!projectRef.activityByDate[d]) {
                        projectRef.activityByDate[d] = { commits: 0, insertions: 0, deletions: 0 };
                    }
                    projectRef.activityByDate[d].commits += 1;
                }
            }

            // Fetch code frequency [timestamp, additions, deletions]
            try {
                const ownerRepo = repo.url.replace('https://github.com/', '').split('/');
                if (ownerRepo.length >= 2) {
                    const owner = ownerRepo[0];
                    const rp = ownerRepo[1];
                    const frequency = await fetchRepoCodeFrequency(owner, rp, PAT);

                    // Find the project reference to append stats to
                    const project = dashboard.projects.find(p => p.path === repo.url);

                    for (const week of frequency) {
                        if (Array.isArray(week) && week.length === 3) {
                            const [ts, adds, dels] = week;
                            const absDels = Math.abs(dels);

                            // Global stats
                            dashboard.totalLinesAdded += adds;
                            dashboard.totalLinesDeleted += absDels;

                            // Project stats
                            if (project) {
                                project.linesAdded += adds;
                                project.linesDeleted += absDels;
                            }

                            // Find date bucket
                            const d = new Date(ts * 1000).toISOString().split('T')[0];

                            // Global timeline
                            if (!dashboard.activityByDate[d]) {
                                dashboard.activityByDate[d] = { commits: 0, insertions: 0, deletions: 0 };
                            }
                            dashboard.activityByDate[d].insertions += adds;
                            dashboard.activityByDate[d].deletions += absDels;

                            // Project timeline
                            if (project) {
                                if (!project.activityByDate[d]) {
                                    project.activityByDate[d] = { commits: 0, insertions: 0, deletions: 0 };
                                }
                                project.activityByDate[d].insertions += adds;
                                project.activityByDate[d].deletions += absDels;
                            }
                        }
                    }
                }
            } catch (err) {
                console.warn(`Failed to fetch frequency for ${repo.name}`, err);
            }
        }));
    }

    // Clean up empty activity dates
    for (const [date, stats] of Object.entries(dashboard.activityByDate)) {
        if (stats.commits === 0 && stats.insertions === 0 && stats.deletions === 0) {
            delete dashboard.activityByDate[date];
        }
    }

    // Sort global recent commits and pass all of them down for Heatmap hour-resolution
    dashboard.recentCommits.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    try {
        await fs.writeFile(CACHE_FILE, JSON.stringify(dashboard, null, 2));
    } catch (e) {
        console.error('Failed to write cache', e);
    }

    return dashboard;
}
