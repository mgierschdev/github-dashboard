import { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';

interface HeatmapChartProps {
    commits: { date: string }[];
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => {
    if (i === 0) return '12 AM';
    if (i < 12) return `${i} AM`;
    if (i === 12) return '12 PM';
    return `${i - 12} PM`;
});

export function HeatmapChart({ commits }: HeatmapChartProps) {
    // We create a 7 Days (row) x 24 Hours (col) flex grid.
    // This perfectly routes the time-stamped node commits visually by Day and Hour.
    const heatmap = useMemo(() => {
        const grid: number[][] = Array(7).fill(0).map(() => Array(24).fill(0));
        let maxVal = 0;

        commits.forEach((commit) => {
            const d = new Date(commit.date);
            const day = d.getDay();
            const hour = d.getHours();

            grid[day][hour] += 1;

            if (grid[day][hour] > maxVal) {
                maxVal = grid[day][hour];
            }
        });

        return { grid, maxVal };
    }, [commits]);

    const getColor = (val: number, max: number) => {
        if (val === 0) return 'bg-white/5 border-white/5';
        const intensity = Math.max(0.2, val / max);

        // Return a sleek emerald color scheme based on intensity
        if (intensity < 0.25) return 'bg-emerald-500/20 border-emerald-500/30';
        if (intensity < 0.50) return 'bg-emerald-500/40 border-emerald-500/50';
        if (intensity < 0.75) return 'bg-emerald-500/60 border-emerald-500/70';
        return 'bg-emerald-500 border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]';
    };

    return (
        <div className="w-full h-full bg-white/5 border border-white/10 rounded-xl p-6 flex flex-col">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-emerald-400" />
                Productivity Heatmap
            </h3>

            <div className="flex-1 overflow-x-auto custom-scrollbar pb-2">
                <div className="min-w-[500px]">
                    <div className="flex mb-2">
                        <div className="w-10 shrink-0" /> {/* Spacer for days */}
                        <div className="flex-1 flex justify-between text-xs text-muted-foreground px-2">
                            {HOURS.filter((_, i) => i % 3 === 0).map(h => <span key={h} className="w-8 text-center">{h}</span>)}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5 shrink-0">
                        {DAYS.map((day, dayIdx) => (
                            <div key={day} className="flex items-center gap-2">
                                <span className="w-8 shrink-0 text-[10px] font-medium text-muted-foreground text-right">
                                    {day}
                                </span>
                                <div className="flex-1 flex gap-1.5 h-6 lg:h-8">
                                    {heatmap.grid[dayIdx].map((val, hourIdx) => (
                                        <div
                                            key={hourIdx}
                                            className={`flex-1 rounded-sm border transition-all hover:scale-125 hover:z-10 relative group ${getColor(val, heatmap.maxVal)}`}
                                        >
                                            {/* Tooltip */}
                                            {val > 0 && (
                                                <div className="absolute opacity-0 group-hover:opacity-100 transition-opacity bottom-full mb-2 left-1/2 -translate-x-1/2 bg-popover border border-white/10 text-popover-foreground text-[10px] py-1 px-2 rounded pointer-events-none whitespace-nowrap z-50 shadow-xl">
                                                    {val} commits on {day}s at {HOURS[hourIdx]}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div className="mt-4 pt-2 flex items-center justify-end gap-2 text-xs text-muted-foreground border-t border-white/5">
                <span>Less</span>
                <div className="flex gap-1">
                    <div className="w-3 h-3 rounded-sm bg-white/5 border border-white/5" />
                    <div className="w-3 h-3 rounded-sm bg-emerald-500/20 border-emerald-500/30" />
                    <div className="w-3 h-3 rounded-sm bg-emerald-500/40 border-emerald-500/50" />
                    <div className="w-3 h-3 rounded-sm bg-emerald-500/60 border-emerald-500/70" />
                    <div className="w-3 h-3 rounded-sm bg-emerald-500 border-emerald-400" />
                </div>
                <span>More</span>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    height: 6px;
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
