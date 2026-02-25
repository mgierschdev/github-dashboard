'use client';

import { useMemo } from 'react';
import {
    ComposedChart,
    Area,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from 'recharts';
import { format, parseISO } from 'date-fns';

interface ActivityChartProps {
    data: Record<string, { insertions: number; deletions: number; commits: number }>;
    timeFilter?: string;
}

export function ActivityChart({ data, timeFilter }: ActivityChartProps) {
    // Convert object data to array and sort by date for Recharts
    const chartData = useMemo(() => {
        return Object.entries(data)
            .map(([date, stats]) => ({
                date,
                ...stats,
                // Calculate a net value for visualization if needed, but plotting insertions/deletions usually looks better
                net: stats.insertions - stats.deletions
            }))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [data]);

    if (chartData.length === 0) {
        return (
            <div className="h-[350px] flex items-center justify-center text-muted-foreground glass-panel rounded-xl">
                No activity data found
            </div>
        );
    }

    return (
        <div className="glass-panel p-6 rounded-xl animate-fade-in stagger-2 w-full">
            <div className="mb-6">
                <h2 className="text-xl font-bold tracking-tight">Coding Activity Over Time</h2>
                <p className="text-sm text-muted-foreground mt-1">Lines added vs removed per day</p>
            </div>

            <div className="h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                        data={chartData}
                        margin={{
                            top: 10,
                            right: 10,
                            left: -20,
                            bottom: 0,
                        }}
                    >
                        <defs>
                            <linearGradient id="colorInsertions" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorDeletions" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.1)" />
                        <XAxis
                            dataKey="date"
                            tickFormatter={(val) => {
                                try {
                                    const formatStr = (timeFilter === '1y' || timeFilter === 'all') ? 'MMM yyyy' : 'MMM d';
                                    return format(parseISO(String(val)), formatStr);
                                } catch (e) {
                                    return val;
                                }
                            }}
                            stroke="#a1a1aa"
                            fontSize={12}
                            tickMargin={10}
                            minTickGap={40}
                        />
                        <YAxis
                            yAxisId="left"
                            stroke="#a1a1aa"
                            fontSize={12}
                            tickFormatter={(val) => val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                        />
                        <YAxis
                            yAxisId="right"
                            orientation="right"
                            stroke="#6366f1"
                            fontSize={12}
                            tickFormatter={(val) => val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                        />
                        <Tooltip
                            content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                    return (
                                        <div className="glass-panel p-3 rounded-lg border border-border shadow-xl">
                                            <p className="font-medium text-sm mb-2 text-foreground">
                                                {format(parseISO(String(label || '')), 'MMM d, yyyy')}
                                            </p>
                                            {payload.filter((e: any) => e.name !== 'commits').map((entry: any, index: number) => (
                                                <div key={index} className="flex items-center gap-2 text-sm justify-between w-32">
                                                    <span style={{ color: entry.color }}>
                                                        {entry.name === 'insertions' ? 'Added' : 'Removed'}
                                                    </span>
                                                    <span className="font-bold text-foreground">
                                                        {Number(entry.value).toLocaleString()}
                                                    </span>
                                                </div>
                                            ))}
                                            <div className="mt-2 pt-2 border-t border-border flex items-center justify-between text-sm w-32">
                                                <span className="text-muted-foreground">Commits</span>
                                                <span className="font-bold text-foreground">{payload[0].payload.commits}</span>
                                            </div>
                                        </div>
                                    );
                                }
                                return null;
                            }}
                        />
                        <Area
                            yAxisId="left"
                            type="monotone"
                            dataKey="insertions"
                            stroke="#10b981"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorInsertions)"
                            name="insertions"
                        />
                        <Area
                            yAxisId="left"
                            type="monotone"
                            dataKey="deletions"
                            stroke="#f43f5e"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorDeletions)"
                            name="deletions"
                        />
                        <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="commits"
                            stroke="#6366f1"
                            strokeWidth={2}
                            dot={false}
                            name="commits"
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
