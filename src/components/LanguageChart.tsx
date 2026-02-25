'use client';

import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface LanguageChartProps {
    languages: Record<string, number>;
}

const COLORS = [
    '#3b82f6', // blue-500
    '#10b981', // emerald-500
    '#f59e0b', // amber-500
    '#ef4444', // red-500
    '#8b5cf6', // violet-500
    '#ec4899', // pink-500
    '#06b6d4', // cyan-500
    '#f97316', // orange-500
    '#84cc16', // lime-500
    '#6366f1', // indigo-500
];

export function LanguageChart({ languages }: LanguageChartProps) {
    const chartData = useMemo(() => {
        // Convert to array, sort by count descending, and take top 10
        const rawData = Object.entries(languages)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

        if (rawData.length <= 10) return rawData;

        // Group the rest into "Other"
        const top10 = rawData.slice(0, 9);
        const otherValue = rawData.slice(9).reduce((sum, item) => sum + item.value, 0);

        return [...top10, { name: 'Other', value: otherValue }];
    }, [languages]);

    if (chartData.length === 0) {
        return (
            <div className="h-[350px] flex items-center justify-center text-muted-foreground glass-panel rounded-xl">
                No language data found
            </div>
        );
    }

    return (
        <div className="glass-panel p-6 rounded-xl animate-fade-in stagger-3 w-full flex flex-col">
            <div className="mb-2">
                <h2 className="text-xl font-bold tracking-tight">Top Languages</h2>
                <p className="text-sm text-muted-foreground mt-1">Based on file extensions modified</p>
            </div>

            <div className="h-[350px] w-full mt-4 pb-4">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={70}
                            outerRadius={100}
                            paddingAngle={2}
                            dataKey="value"
                            stroke="none"
                            animationBegin={200}
                            animationDuration={1000}
                        >
                            {chartData.map((entry, index) => (
                                <Cell
                                    key={`cell-${index}`}
                                    fill={COLORS[index % COLORS.length]}
                                    className="hover:opacity-80 transition-opacity duration-200 cursor-pointer"
                                />
                            ))}
                        </Pie>
                        <Tooltip
                            contentStyle={{
                                backgroundColor: 'rgba(9, 9, 11, 0.9)',
                                borderColor: '#27272a',
                                borderRadius: '8px',
                                color: '#fafafa',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
                            }}
                            itemStyle={{ color: '#fafafa' }}
                            formatter={(value: any) => [`${Math.round(value / 30).toLocaleString()} lines`, undefined]}
                        />
                        <Legend
                            verticalAlign="bottom"
                            height={72}
                            iconType="circle"
                            formatter={(value) => <span className="text-foreground text-sm ml-1">{value}</span>}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
