import React from 'react';
import { Card, CardContent } from '../../../components/ui/card';
import type { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  colorClass?: string;
  bgColorClass?: string;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  icon: Icon,
  colorClass = 'text-slate-900',
  bgColorClass = 'bg-slate-100',
}) => {
  return (
    <Card>
      <CardContent className="p-5 flex items-center justify-between text-left">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {title}
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {value}
          </p>
        </div>
        <div className={`h-10 w-10 rounded-lg ${bgColorClass} ${colorClass} flex items-center justify-center`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
};
