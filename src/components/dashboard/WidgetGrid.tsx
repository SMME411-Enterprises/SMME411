// src/components/dashboard/WidgetGrid.tsx
import React from 'react';
import { X } from 'lucide-react';
import { BusinessInfo, SaleItem } from '../../types';
import { Card } from '../ui/Card';

interface Widget {
  id: string;
  title: string;
  component: React.ComponentType<any>;
}

interface WidgetGridProps {
  widgets: Widget[];
  onRemoveWidget: (id: string) => void;
  businessInfo?: BusinessInfo;
  salesList?: SaleItem[];
  onAction?: (actionName: string) => void;
}

export function WidgetGrid({ widgets, onRemoveWidget, businessInfo, salesList, onAction }: WidgetGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in mt-6">
      {widgets.map((widget) => {
        const WidgetComponent = widget.component;
        return (
          <Card key={widget.id} radius="xl" padding="none" className="relative group hover:border-indigo-500/40 transition-all duration-200 shadow-md hover:shadow-indigo-950/10">
            {/* Remove widget hover button */}
            <button
              onClick={() => onRemoveWidget(widget.id)}
              className="absolute top-3 right-3 p-1 rounded-md bg-slate-950/80 hover:bg-rose-950 text-slate-500 hover:text-rose-400 border border-slate-800 opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer"
              title={`Remove ${widget.title}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="h-full">
              <React.Suspense fallback={
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 h-full flex flex-col justify-between animate-pulse">
                  <div className="h-4 bg-slate-800 rounded w-1/3"></div>
                  <div className="space-y-3 py-4">
                    <div className="h-8 bg-slate-800 rounded w-1/2"></div>
                    <div className="h-4 bg-slate-800 rounded"></div>
                    <div className="h-4 bg-slate-800 rounded w-5/6"></div>
                  </div>
                  <div className="h-8 bg-slate-800 rounded w-1/4 mt-2"></div>
                </div>
              }>
                <WidgetComponent 
                  businessInfo={businessInfo}
                  salesList={salesList}
                  onAction={onAction}
                />
              </React.Suspense>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export default WidgetGrid;
