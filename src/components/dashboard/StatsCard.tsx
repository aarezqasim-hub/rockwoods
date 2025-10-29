import { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { cn } from '@/src/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  trend?: {
    value: number;
    label: string;
  };
  className?: string;
}

export function StatsCard({
  title,
  value,
  description,
  icon,
  trend,
  className
}: StatsCardProps) {
  return (
    <Card className={cn("transition-all duration-200 hover:shadow-lg hover:-translate-y-1 border-0", className)} style={{ backgroundColor: '#393E46' }}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium" style={{ color: '#EEEEEE', opacity: 0.8 }}>
          {title}
        </CardTitle>
        {icon && (
          <div className="p-2 rounded-full" style={{ backgroundColor: '#00ADB5', opacity: 0.2 }}>
            <div style={{ color: '#00ADB5' }}>{icon}</div>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" style={{ color: '#EEEEEE' }}>{value}</div>
        {description && (
          <p className="text-xs mt-1" style={{ color: '#EEEEEE', opacity: 0.7 }}>
            {description}
          </p>
        )}
        {trend && (
          <div className="flex items-center mt-2">
            <span className="text-xs font-medium" style={{ color: trend.value >= 0 ? '#00ADB5' : '#ff6b6b' }}>
              {trend.value >= 0 ? "+" : ""}{trend.value}%
            </span>
            <span className="text-xs ml-1" style={{ color: '#EEEEEE', opacity: 0.7 }}>
              {trend.label}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}