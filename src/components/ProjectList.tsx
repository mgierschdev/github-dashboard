'use client';

import { ProjectStat } from '@/lib/github-api';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { GitCommit, FolderGit2, Lock, Archive, ExternalLink } from 'lucide-react';

interface ProjectListProps {
    projects: ProjectStat[];
    selectedProjectPath?: string | null;
    onSelectProject?: (path: string | null) => void;
}

export function ProjectList({ projects, selectedProjectPath, onSelectProject }: ProjectListProps) {
    if (!projects || projects.length === 0) {
        return (
            <div className="h-[350px] flex items-center justify-center text-muted-foreground glass-panel rounded-xl">
                No projects scanned yet
            </div>
        );
    }

    return (
        <div className="glass-panel rounded-xl animate-fade-in stagger-4 w-full flex flex-col h-[600px] lg:h-[800px]">
            <div className="p-6 pb-4 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold tracking-tight">Active Projects</h2>
                    <p className="text-sm text-muted-foreground mt-1">Recently modified repositories</p>
                </div>
                <div className="flex items-center gap-3">
                    {selectedProjectPath && (
                        <button
                            onClick={() => onSelectProject?.(null)}
                            className="text-sm font-medium text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 px-4 py-2 rounded-lg transition-colors border border-indigo-500/20"
                        >
                            Back to All Projects
                        </button>
                    )}
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                        <FolderGit2 className="w-5 h-5" />
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto w-full p-2 custom-scrollbar">
                <div className="flex flex-col gap-2 p-4">
                    {projects.map((project, idx) => (
                        <button
                            key={project.path}
                            onClick={() => onSelectProject?.(selectedProjectPath === project.path ? null : project.path)}
                            className={`group flex items-center justify-between p-4 rounded-lg transition-colors border text-left w-full ${selectedProjectPath === project.path
                                ? 'bg-indigo-500/10 border-indigo-500/30 ring-1 ring-inset ring-indigo-500/20'
                                : 'bg-white/5 hover:bg-white/10 border-transparent hover:border-white/10 cursor-pointer'
                                }`}
                            style={{ animationDelay: `${(idx % 10) * 50}ms`, animationFillMode: 'both' }}
                        >
                            <div className="flex items-start gap-4">
                                <div className="p-3 bg-white/5 rounded-lg group-hover:bg-primary/20 group-hover:text-primary transition-colors text-muted-foreground">
                                    <FolderGit2 className="w-6 h-6" />
                                </div>

                                <div className="flex flex-col gap-1">
                                    <span className="font-semibold text-foreground tracking-tight">{project.name}</span>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <a href={project.path} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-primary transition-colors">
                                            <ExternalLink className="w-3 h-3" />
                                            <span className="truncate max-w-[200px]" title={project.path}>
                                                {project.path.replace('https://github.com/', '')}
                                            </span>
                                        </a>
                                        {project.isPrivate && (
                                            <span className="flex items-center gap-1 bg-white/5 px-1.5 py-0.5 rounded border border-white/10" title="Private Repository">
                                                <Lock className="w-3 h-3" />
                                                <span className="text-[10px]">Private</span>
                                            </span>
                                        )}
                                        {project.isArchived && (
                                            <span className="flex items-center gap-1 bg-yellow-500/10 text-yellow-500 px-1.5 py-0.5 rounded border border-yellow-500/20" title="Archived Repository">
                                                <Archive className="w-3 h-3" />
                                                <span className="text-[10px]">Archived</span>
                                            </span>
                                        )}
                                    </div>

                                    {/* Project Description */}
                                    {project.description && (
                                        <p className="text-xs text-muted-foreground/80 line-clamp-2 mt-1 max-w-md">
                                            {project.description}
                                        </p>
                                    )}

                                    {/* Language Stats */}
                                    {Object.keys(project.languages).length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-3 p-3 bg-black/20 rounded-lg border border-white/5">
                                            {Object.entries(project.languages)
                                                .sort((a, b) => b[1] - a[1]) // Sort by largest size
                                                .slice(0, 5) // Top 5 languages
                                                .map(([lang, bytes]) => (
                                                    <div key={lang} className="flex items-center gap-1.5 text-xs">
                                                        <span className="w-2 h-2 rounded-full bg-primary/50"></span>
                                                        <span className="font-medium text-foreground/90">{lang}</span>
                                                        <span className="text-muted-foreground/60 tracking-tight">
                                                            {Math.round(bytes / 30).toLocaleString()} lines
                                                        </span>
                                                    </div>
                                                ))}
                                            {Object.keys(project.languages).length > 5 && (
                                                <div className="text-xs text-muted-foreground/50 self-center">
                                                    +{Object.keys(project.languages).length - 5} more
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-col items-end gap-1 text-right">
                                <div className="flex items-center gap-1.5 font-medium text-foreground">
                                    <GitCommit className="w-4 h-4 text-emerald-400" />
                                    {project.commits.toLocaleString()} commits
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    Active {formatDistanceToNow(parseISO(project.lastActive), { addSuffix: true })}
                                </span>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
