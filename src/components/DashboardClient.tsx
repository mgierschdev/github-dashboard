'use client';

import { useState, useMemo } from 'react';
import { DashboardData } from '@/lib/github-api';
import { StatCard, StatCardsGrid } from '@/components/StatCards';
import { ActivityChart } from '@/components/ActivityChart';
import { LanguageChart } from '@/components/LanguageChart';
import { ProjectList } from '@/components/ProjectList';
import { RecentActivityFeed } from '@/components/RecentActivityFeed';
import { HeatmapChart } from '@/components/HeatmapChart';
import { Github, FolderGit2, Code2, PlusCircle, MinusCircle, GitCommitHorizontal, RefreshCcw, XCircle, Star, GitFork, Flame, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface DashboardClientProps {
    data: DashboardData;
}

type TimeFilter = '7d' | '30d' | '1y' | 'all';

export function DashboardClient({ data }: DashboardClientProps) {
    const router = useRouter();
    const [filter, setFilter] = useState<TimeFilter>('1y');
    const [isSyncing, setIsSyncing] = useState(false);
    const [selectedProjectPath, setSelectedProjectPath] = useState<string | null>(null);

    const handleSync = async () => {
        setIsSyncing(true);
        try {
            await fetch('/api/stats?sync=true');
            router.refresh(); // Refresh Next.js server component to fetch fresh generic data
        } finally {
            setIsSyncing(false);
        }
    };

    // Filter the activity data based on the selected timeframe
    const filteredData = useMemo(() => {
        const now = new Date();
        let cutoff = new Date(0); // All time

        if (filter === '7d') {
            cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        } else if (filter === '30d') {
            cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        } else if (filter === '1y') {
            cutoff = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        }

        const selectedProject = selectedProjectPath
            ? data.projects.find(p => p.path === selectedProjectPath)
            : null;

        const sourceActivityByDate = selectedProject ? selectedProject.activityByDate : data.activityByDate;

        const filteredActivity: Record<string, { insertions: number; deletions: number; commits: number }> = {};
        let scopedCommits = 0;
        let scopedInsertions = 0;
        let scopedDeletions = 0;

        // If cutoff is "all time", find the minimum date in the raw data
        let minDate = new Date(cutoff);
        if (filter === 'all') {
            const dates = Object.keys(sourceActivityByDate).sort();
            if (dates.length > 0) {
                minDate = new Date(dates[0]);
            } else {
                // Safeguard against missing data setting minDate to 1970
                minDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days
            }
        }

        // Prepare the date range dictionary with zeros to ensure charting does not skip days
        const iterDate = new Date(minDate);
        const end = new Date(now);
        while (iterDate <= end) {
            const dateStr = iterDate.toISOString().split('T')[0];
            filteredActivity[dateStr] = { commits: 0, insertions: 0, deletions: 0 };
            iterDate.setDate(iterDate.getDate() + 1);
        }

        Object.entries(sourceActivityByDate).forEach(([dateStr, stats]) => {
            if (filteredActivity[dateStr] !== undefined) {
                // Only merge inside our active domain
                filteredActivity[dateStr] = stats;
                scopedCommits += stats.commits;
                scopedInsertions += stats.insertions || 0;
                scopedDeletions += stats.deletions || 0;
            }
        });

        // Calculate Streaks
        let maxStreak = 0;
        let currentStreak = 0;
        let tempStreak = 0;

        const dates = Object.keys(sourceActivityByDate).sort();
        if (dates.length > 0) {
            // 1. Longest Streak
            const firstDate = new Date(dates[0]);
            const iterStrk = new Date(firstDate);
            const endStrk = new Date(now);

            while (iterStrk <= endStrk) {
                const dStr = iterStrk.toISOString().split('T')[0];
                if (sourceActivityByDate[dStr] && sourceActivityByDate[dStr].commits > 0) {
                    tempStreak++;
                    if (tempStreak > maxStreak) maxStreak = tempStreak;
                } else {
                    tempStreak = 0;
                }
                iterStrk.setDate(iterStrk.getDate() + 1);
            }

            // 2. Current Streak (anchor to today or yesterday)
            const todayStr = now.toISOString().split('T')[0];
            const yesterday = new Date(now);
            yesterday.setDate(now.getDate() - 1);

            let anchor = new Date(now);
            if (!sourceActivityByDate[todayStr] || sourceActivityByDate[todayStr].commits === 0) {
                anchor = yesterday;
            }

            let curIter = new Date(anchor);
            while (true) {
                const dStr = curIter.toISOString().split('T')[0];
                if (sourceActivityByDate[dStr] && sourceActivityByDate[dStr].commits > 0) {
                    currentStreak++;
                    curIter.setDate(curIter.getDate() - 1);
                } else {
                    break;
                }
            }
        }

        // Scope recent commits (which are now un-capped for the exact hour-resolution Heatmap)
        const recentCommitsScope = selectedProject ? selectedProject.recentCommits : data.recentCommits;

        return {
            recentCommits: recentCommitsScope,
            activity: filteredActivity,
            commits: filter === 'all'
                ? (selectedProject ? selectedProject.commits : data.totalCommits)
                : scopedCommits,
            insertions: scopedInsertions,
            deletions: scopedDeletions,
            velocity: scopedDeletions > 0 ? (scopedInsertions / scopedDeletions) : (scopedInsertions > 0 ? 999 : 0),
            currentStreak,
            maxStreak,
            stars: selectedProject ? selectedProject.stars : data.totalStars,
            forks: selectedProject ? selectedProject.forks : data.totalForks,
            languages: selectedProject ? selectedProject.languages : data.languages,
            totalLinesAdded: selectedProject ? selectedProject.linesAdded : data.totalLinesAdded,
            totalLinesDeleted: selectedProject ? selectedProject.linesDeleted : data.totalLinesDeleted,
            totalProjects: selectedProject ? 1 : data.totalProjects
        };
    }, [data, filter, selectedProjectPath]);

    return (
        <main className="min-h-screen bg-background text-foreground p-6 md:p-12 font-sans selection:bg-primary/30">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10 animate-fade-in">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2.5 bg-primary/10 text-primary rounded-xl">
                                <Github className="w-6 h-6" />
                            </div>
                            <h1 className="text-3xl font-extrabold tracking-tight">GitHub Dashboard</h1>
                        </div>
                        <p className="text-muted-foreground max-w-xl">
                            A premium overview of your GitHub repositories, coding activity, and language preferences.
                        </p>
                    </div>

                    <div className="flex flex-col items-end gap-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-white/5 py-2 px-4 rounded-full border border-white/5">
                            <span className="relative flex h-2 w-2 mr-1">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            {data.lastSynced ? `Synced ${new Date(data.lastSynced).toLocaleTimeString()}` : 'Live GitHub API'}
                        </div>
                        <button
                            onClick={handleSync}
                            disabled={isSyncing}
                            className="flex items-center gap-2 text-sm bg-primary/10 hover:bg-primary/20 text-primary py-2 px-4 rounded-full transition-colors disabled:opacity-50"
                        >
                            <RefreshCcw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                            {isSyncing ? 'Syncing...' : 'Sync with GitHub'}
                        </button>

                        {/* Selected Project Indicator */}
                        {selectedProjectPath && (
                            <button
                                onClick={() => setSelectedProjectPath(null)}
                                className="flex items-center gap-2 text-sm bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 py-2 px-4 rounded-full transition-colors border border-indigo-500/30"
                            >
                                <span className="max-w-[150px] truncate">Viewing: {data.projects.find(p => p.path === selectedProjectPath)?.name}</span>
                                <XCircle className="w-4 h-4" />
                            </button>
                        )}

                        {/* Time Filters */}
                        <div className="flex p-1 bg-white/5 rounded-lg border border-white/10">
                            <button
                                onClick={() => setFilter('7d')}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${filter === '7d' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                Weekly
                            </button>
                            <button
                                onClick={() => setFilter('30d')}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${filter === '30d' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                Monthly
                            </button>
                            <button
                                onClick={() => setFilter('1y')}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${filter === '1y' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                Yearly
                            </button>
                            <button
                                onClick={() => setFilter('all')}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${filter === 'all' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                All Time
                            </button>
                        </div>
                    </div>
                </header>

                {/* Top Stats */}
                <StatCardsGrid>
                    <StatCard
                        title={selectedProjectPath ? "Viewing Project" : "Total Projects"}
                        value={filteredData.totalProjects}
                        icon={FolderGit2}
                        delay="stagger-1"
                        description={selectedProjectPath ? "Isolated Repository View" : "Active & Archived Repositories"}
                    />
                    <StatCard
                        title="Total Contributions"
                        value={filteredData.commits}
                        icon={GitCommitHorizontal}
                        delay="stagger-2"
                        description={filter === 'all' ? "Lifelong account commits" : "Commits in selected period"}
                    />
                    <StatCard
                        title="Lines Added"
                        value={filteredData.insertions > 0 ? filteredData.insertions : filteredData.totalLinesAdded}
                        icon={PlusCircle}
                        delay="stagger-3"
                        description={filter === 'all' ? "Lifelong account additions" : "Additions in selected period"}
                    />
                    <StatCard
                        title="Lines Removed"
                        value={filteredData.deletions > 0 ? filteredData.deletions : filteredData.totalLinesDeleted}
                        icon={MinusCircle}
                        delay="stagger-4"
                        description={filter === 'all' ? "Lifelong account deletions" : "Deletions in selected period"}
                    />
                </StatCardsGrid>

                {/* Additional Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mt-6">
                    <StatCard
                        title="Stars"
                        value={filteredData.stars}
                        icon={Star}
                        delay="stagger-1"
                        description="Total received stars"
                    />
                    <StatCard
                        title="Forks"
                        value={filteredData.forks}
                        icon={GitFork}
                        delay="stagger-2"
                        description="Times repositories were forked"
                    />
                    <StatCard
                        title="Commit Streaks"
                        value={filteredData.currentStreak}
                        icon={Flame}
                        delay="stagger-3"
                        description={`Current streak (Max: ${filteredData.maxStreak} days)`}
                    />
                    <StatCard
                        title="Code Velocity"
                        value={filteredData.velocity === 999 ? 'High' : `${filteredData.velocity.toFixed(2)}x`}
                        icon={Zap}
                        delay="stagger-4"
                        description="Ratio of insertions to deletions"
                    />
                </div>

                {/* Main Charts area */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 flex flex-col gap-6">
                        <ActivityChart data={filteredData.activity} timeFilter={filter} />
                        <HeatmapChart commits={filteredData.recentCommits} />
                    </div>
                    <div className="lg:col-span-1 flex flex-col gap-6">
                        <LanguageChart languages={filteredData.languages || {}} />
                        <div className="flex-1 min-h-[400px]">
                            <RecentActivityFeed commits={filteredData.recentCommits.slice(0, 50)} />
                        </div>
                    </div>
                </div>

                {/* Bottom area */}
                <div className="grid grid-cols-1 gap-6">
                    <ProjectList
                        projects={data.projects}
                        selectedProjectPath={selectedProjectPath}
                        onSelectProject={setSelectedProjectPath}
                    />
                </div>
            </div>
        </main>
    );
}
