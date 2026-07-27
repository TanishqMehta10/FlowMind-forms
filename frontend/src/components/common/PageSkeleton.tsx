import React from 'react';

export const PageSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 p-6 space-y-6">
      {/* Top Bar Skeleton */}
      <div className="h-14 bg-white border border-slate-200 rounded-2xl flex items-center justify-between px-4 animate-pulse">
        <div className="flex items-center space-x-3">
          <div className="h-8 w-20 bg-slate-200 rounded-lg" />
          <div className="h-4 w-px bg-slate-200" />
          <div className="space-y-1">
            <div className="h-4 w-32 bg-slate-200 rounded" />
            <div className="h-3 w-20 bg-slate-100 rounded" />
          </div>
        </div>
        <div className="h-8 w-24 bg-slate-200 rounded-lg" />
      </div>

      {/* Main Grid Skeletons */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Sidebar Skeleton (left) */}
        <div className="md:col-span-1 bg-white border border-slate-200 rounded-2xl p-4 space-y-4 animate-pulse">
          <div className="h-5 w-24 bg-slate-200 rounded" />
          <div className="h-px bg-slate-100" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-9 bg-slate-50 border border-slate-100 rounded-xl" />
            ))}
          </div>
        </div>

        {/* Canvas/List Skeleton (middle/right) */}
        <div className="md:col-span-3 bg-white border border-slate-200 rounded-2xl p-6 space-y-6 animate-pulse">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="space-y-2">
              <div className="h-5 w-48 bg-slate-200 rounded" />
              <div className="h-3 w-64 bg-slate-100 rounded" />
            </div>
            <div className="h-9 w-28 bg-slate-200 rounded-xl" />
          </div>

          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-slate-100 rounded-2xl p-4 flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                  <div className="h-4 w-12 bg-slate-100 rounded" />
                </div>
                <div className="h-3 w-full bg-slate-50 rounded" />
                <div className="h-3 w-2/3 bg-slate-50 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default PageSkeleton;
