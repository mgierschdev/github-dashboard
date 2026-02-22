import { GitCommitHorizontal, ExternalLink } from 'lucide-react';

interface RecentCommit {
    repoName: string;
    message: string;
    date: string;
    url: string;
    oid: string;
}

export function RecentActivityFeed({ commits }: { commits: RecentCommit[] }) {
    if (!commits || commits.length === 0) {
        return (
            <div className="w-full h-full bg-white/5 border border-white/10 rounded-xl p-6 flex flex-col items-center justify-center text-muted-foreground">
                <GitCommitHorizontal className="w-8 h-8 mb-2 opacity-20" />
                <p>No recent activity found.</p>
            </div>
        );
    }

    return (
        <div className="w-full h-full bg-white/5 border border-white/10 rounded-xl p-6 flex flex-col">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <GitCommitHorizontal className="w-5 h-5 text-indigo-400" />
                Recent Activity
            </h3>

            <div className="flex-1 overflow-y-auto pr-2 space-y-4 min-h-[300px] max-h-[500px] custom-scrollbar">
                {commits.map((commit, i) => {
                    const d = new Date(commit.date);

                    return (
                        <div key={commit.oid + i} className="group relative flex gap-4 pb-4">
                            {/* Timeline line */}
                            {i !== commits.length - 1 && (
                                <div className="absolute top-8 bottom-0 left-[11px] w-[2px] bg-white/10 group-hover:bg-indigo-500/20 transition-colors" />
                            )}

                            {/* Dot */}
                            <div className="relative z-10 w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/50 flex items-center justify-center shrink-0 mt-1">
                                <div className="w-2 h-2 rounded-full bg-indigo-400" />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0 bg-white/5 hover:bg-white/10 p-3 rounded-lg border border-transparent hover:border-white/10 transition-colors shadow-sm">
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <span className="text-xs font-semibold text-emerald-400 truncate">
                                        {commit.repoName}
                                    </span>
                                    <span className="text-xs text-muted-foreground/70 whitespace-nowrap">
                                        {d.toLocaleDateString()} {d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <p className="text-sm text-foreground/90 line-clamp-2 leading-relaxed">
                                    {commit.message}
                                </p>
                                <a
                                    href={commit.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 mt-2 text-xs text-indigo-400/80 hover:text-indigo-300 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    View Commit <ExternalLink className="w-3 h-3" />
                                </a>
                            </div>
                        </div>
                    );
                })}
            </div>
            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.2);
                }
            `}</style>
        </div>
    );
}
