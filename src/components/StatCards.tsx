import { LucideIcon } from 'lucide-react';
import { cn, formatNumber } from '@/lib/utils';
import { ReactNode } from 'react';

interface StatCardProps {
    title: string;
    value: number | string;
    icon: LucideIcon;
    description?: string;
    trend?: {
        value: number;
        label: string;
        isPositive: boolean;
    };
    className?: string;
    delay?: string;
}

export function StatCard({ title, value, icon: Icon, description, trend, className, delay = '' }: StatCardProps) {
    return (
        <div className={cn("glass-card rounded-xl p-6 flex flex-col gap-4 animate-fade-in", delay, className)}>
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-muted-foreground tracking-wide">{title}</h3>
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    <Icon className="w-5 h-5" />
                </div>
            </div>

            <div>
                <div className="text-3xl font-bold tracking-tight">
                    {typeof value === 'number' ? formatNumber(value) : value}
                </div>

                {(description || trend) && (
                    <div className="text-sm mt-2 flex items-center gap-2">
                        {trend && (
                            <span className={cn(
                                "font-medium",
                                trend.isPositive ? "text-emerald-400" : "text-rose-400"
                            )}>
                                {trend.isPositive ? '+' : '-'}{trend.value}%
                            </span>
                        )}
                        <span className="text-muted-foreground">
                            {trend?.label || description}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}

interface StatCardsGridProps {
    children: ReactNode;
    className?: string;
}

export function StatCardsGrid({ children, className }: StatCardsGridProps) {
    return (
        <div className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6", className)}>
            {children}
        </div>
    );
}
