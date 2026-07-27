import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { tasksService } from '../../../services/tasks.service';
import { TaskTable } from './TaskTable';
import { TaskCard } from './TaskCard';
import { EmptyState } from '../../dashboard/components/EmptyState';
import { Search, Filter, Layers } from 'lucide-react';
import { Pagination } from '../../../components/ui/pagination';

export const TasksPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Fetch my active tasks
  const { data: tasksData, isLoading } = useQuery({
    queryKey: ['tasks', page, searchQuery, statusFilter],
    queryFn: () => tasksService.getMyTasks({
      page,
      limit,
      search: searchQuery || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
    }),
  });

  const tasks = tasksData?.items || [];
  const total = tasksData?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  return (
    <div className="space-y-6 text-left">
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center">
          <Layers className="h-5 w-5 mr-2 text-slate-500" />
          Task Workspace
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Review and process workflow progression approval tasks assigned to you.
        </p>
      </div>

      <div className="space-y-4">
        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search by Task ID, Step ID, or Role..."
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl text-xs placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 bg-white"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-2 bg-white border border-slate-300 rounded-xl px-3 py-2 shrink-0">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={handleStatusChange}
              className="text-xs bg-transparent border-none text-slate-700 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all">All tasks</option>
              <option value="pending">Pending</option>
              <option value="claimed">Claimed</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
              <option value="returned">Returned</option>
            </select>
          </div>
        </div>

        {/* Tasks results grid list */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            message="No Tasks Found"
            description="Your inbox queue is empty. No tasks matched your filters."
          />
        ) : (
          <div className="space-y-3">
            {/* Desktop Table View */}
            <TaskTable
              tasks={tasks}
              onViewDetails={(taskId) => navigate(`/tasks/${taskId}`)}
            />

            {/* Mobile Cards View */}
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onViewDetails={(taskId) => navigate(`/tasks/${taskId}`)}
              />
            ))}

            {/* Pagination Controls */}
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
export default TasksPage;
