import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditLogsService } from '../../../services/audit-logs.service';
import { Pagination } from '../../../components/ui/pagination';
import { Card, CardContent } from '../../../components/ui/card';
import { Search, Filter, History, Calendar } from 'lucide-react';

export const AuditLogsPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data: logsData, isLoading, isError } = useQuery({
    queryKey: ['audit-logs', page, searchQuery, actionFilter, fromDate, toDate],
    queryFn: () => auditLogsService.getAuditLogs({
      page,
      limit,
      search: searchQuery || undefined,
      action: actionFilter || undefined,
      from_date: fromDate ? new Date(fromDate).toISOString() : undefined,
      to_date: toDate ? new Date(toDate).toISOString() : undefined,
    }),
  });

  const logs = logsData?.items || [];
  const total = logsData?.total || 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6 text-left">
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center">
          <History className="h-5 w-5 mr-2 text-slate-500" />
          Audit Logs
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Trace administrative changes and workflow state transitions across the platform.
        </p>
      </div>

      <div className="space-y-4">
        {/* Filters Panel */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          {/* Search Box */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              placeholder="Search comments or statuses..."
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 bg-white"
            />
          </div>

          {/* Action Filter */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Filter className="h-4 w-4" />
            </span>
            <select
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 bg-white cursor-pointer"
            >
              <option value="">All actions</option>
              <option value="approve">Approve</option>
              <option value="reject">Reject</option>
              <option value="return">Return</option>
              <option value="comment">Comment</option>
            </select>
          </div>

          {/* From Date */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Calendar className="h-4 w-4" />
            </span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 bg-white"
            />
          </div>

          {/* To Date */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Calendar className="h-4 w-4" />
            </span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => { setToDate(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 bg-white"
            />
          </div>
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <Card className="border-rose-200 bg-rose-50">
            <CardContent className="p-5 text-rose-700 font-medium text-sm text-center">
              Error fetching audit logs.
            </CardContent>
          </Card>
        ) : logs.length === 0 ? (
          <Card className="py-12 border-dashed border-slate-200 text-center">
            <History className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-800">No logs found</h3>
          </Card>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Timestamp</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actor ID</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">State Transition</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Comments/Metadata</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold uppercase text-slate-900">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                          log.action === 'approve'
                            ? 'bg-emerald-100 text-emerald-800'
                            : log.action === 'reject'
                            ? 'bg-rose-100 text-rose-800'
                            : log.action === 'return'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-700 font-medium">
                        {log.actor_id ? `User #${log.actor_id}` : 'System'}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {log.previous_status ? `${log.previous_status} → ` : ''}
                        <span className="font-semibold text-slate-900">{log.new_status}</span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 max-w-xs truncate">
                        {log.log_metadata?.comments || log.log_metadata?.comment || JSON.stringify(log.log_metadata) || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  );
};
export default AuditLogsPage;
