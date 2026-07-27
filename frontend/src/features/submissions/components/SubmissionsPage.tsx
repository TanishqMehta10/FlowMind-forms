import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formsService } from '../../../services/forms.service';
import { submissionsService } from '../../../services/submissions.service';
import { SubmissionsTable } from './SubmissionsTable';
import { SubmissionCard } from './SubmissionCard';
import { EmptyState } from '../../dashboard/components/EmptyState';
import { Search, Filter, Database } from 'lucide-react';
import { Pagination } from '../../../components/ui/pagination';
import { Button } from '../../../components/ui/button';
import { exportService } from '../../../services/export.service';

export const SubmissionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedFormId, setSelectedFormId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const limit = 10;
  const [exporting, setExporting] = useState(false);

  const [formSearch, setFormSearch] = useState('');
  const [formPage, setFormPage] = useState(1);
  const [accumulatedForms, setAccumulatedForms] = useState<any[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Fetch all forms with pagination and search
  const { data: formsData, isLoading: isLoadingForms, isFetching: isFetchingForms } = useQuery({
    queryKey: ['forms-list-sub', formPage, formSearch],
    queryFn: () => formsService.getForms({
      page: formPage,
      limit: 10,
      search: formSearch || undefined,
    }),
  });

  const formsTotal = formsData?.total || 0;

  // Accumulate paginated/searched forms
  React.useEffect(() => {
    if (formsData?.items) {
      if (formPage === 1) {
        setAccumulatedForms(formsData.items);
      } else {
        setAccumulatedForms((prev) => {
          const prevIds = new Set(prev.map((f) => f.id));
          const newItems = formsData.items.filter((f) => !prevIds.has(f.id));
          return [...prev, ...newItems];
        });
      }
    }
  }, [formsData, formPage]);

  // Click outside to close dropdown
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleFormSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormSearch(e.target.value);
    setFormPage(1);
  };

  const loadMoreForms = () => {
    if (accumulatedForms.length < formsTotal && !isFetchingForms) {
      setFormPage((prev) => prev + 1);
    }
  };

  const handleDropdownScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollHeight - target.scrollTop <= target.clientHeight + 10) {
      loadMoreForms();
    }
  };

  // Fetch submissions for chosen form
  const { data: submissionsData, isLoading: isLoadingSubmissions } = useQuery({
    queryKey: ['submissions', selectedFormId, page, searchQuery, statusFilter],
    queryFn: () => submissionsService.getSubmissions(selectedFormId!, {
      page,
      limit,
      search: searchQuery || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
    }),
    enabled: selectedFormId !== null,
  });

  const submissions = submissionsData?.items || [];
  const total = submissionsData?.total || 0;
  const totalPages = Math.ceil(total / limit);

  // Set default form choice once loaded
  React.useEffect(() => {
    if (accumulatedForms.length > 0 && selectedFormId === null) {
      setSelectedFormId(accumulatedForms[0].id);
    }
  }, [accumulatedForms, selectedFormId]);

  const handleSelectForm = (id: number) => {
    setSelectedFormId(id);
    setIsDropdownOpen(false);
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    setExporting(true);
    try {
      const blob = await exportService.exportSubmissions(format, selectedFormId || undefined);
      exportService.triggerDownload(blob, `submissions_export_${Date.now()}.${format === 'excel' ? 'xlsx' : format}`);
    } catch (e) {
      console.error('Failed to export', e);
    } finally {
      setExporting(false);
    }
  };
  const selectedForm = accumulatedForms.find((f) => f.id === selectedFormId);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Database className="h-5 w-5 mr-2 text-slate-500" />
            Submission Records
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Review, inspect, and trace responses submitted by users.
          </p>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => handleExport('csv')} disabled={exporting || submissions.length === 0}>
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('excel')} disabled={exporting || submissions.length === 0}>
            Export Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('pdf')} disabled={exporting || submissions.length === 0}>
            Export PDF
          </Button>
        </div>
      </div>

      {/* Select Form Row */}
      <div className="flex flex-col sm:flex-row gap-4 bg-white border border-slate-200 rounded-2xl p-4 items-center relative z-20">
        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0">
          Source Form Template:
        </label>
        {isLoadingForms && accumulatedForms.length === 0 ? (
          <div className="h-9 w-48 bg-slate-100 rounded-xl animate-pulse" />
        ) : (
          <div ref={dropdownRef} className="relative flex-1 max-w-sm w-full text-xs">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-white border border-slate-350 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 cursor-pointer shadow-xs text-left"
            >
              <span className="truncate">
                {selectedForm ? selectedForm.title : 'Select a form template...'}
              </span>
              <span className="ml-2 text-slate-400 shrink-0 text-[10px]">▼</span>
            </button>

            {isDropdownOpen && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-lg z-50 p-3 space-y-2 max-h-80 flex flex-col">
                {/* Search Box */}
                <input
                  type="text"
                  value={formSearch}
                  onChange={handleFormSearchChange}
                  placeholder="Search form templates..."
                  className="w-full px-3 py-2 border border-slate-350 rounded-xl text-xs placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 bg-white"
                  autoFocus
                />

                {/* Forms Scroll Container (Lazy Loading) */}
                <div
                  onScroll={handleDropdownScroll}
                  className="flex-1 overflow-y-auto max-h-48 space-y-1 pr-1"
                >
                  {accumulatedForms.length === 0 ? (
                    <div className="py-6 text-center text-slate-400 text-xs italic">
                      {isFetchingForms ? 'Searching...' : 'No forms found'}
                    </div>
                  ) : (
                    accumulatedForms.map((f) => {
                      const isSelected = f.id === selectedFormId;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => handleSelectForm(f.id)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 flex items-center justify-between ${
                            isSelected
                              ? 'bg-slate-950 text-white'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate">{f.title}</span>
                          {isSelected && <span className="ml-1.5 text-xs text-white">✓</span>}
                        </button>
                      );
                    })
                  )}

                  {/* Loading Spinner */}
                  {isFetchingForms && (
                    <div className="py-2 flex items-center justify-center text-slate-400 text-[10px]">
                      <div className="h-3.5 w-3.5 border-2 border-slate-300 border-t-transparent rounded-full animate-spin mr-1.5" />
                      Loading templates...
                    </div>
                  )}

                  {/* Manual Load More fallback */}
                  {accumulatedForms.length < formsTotal && !isFetchingForms && (
                    <button
                      type="button"
                      onClick={loadMoreForms}
                      className="w-full text-center text-[10px] text-blue-600 hover:text-blue-800 font-bold py-1.5 mt-1 border border-dashed border-blue-200 rounded-lg hover:bg-blue-50/50"
                    >
                      + Load More Templates ({accumulatedForms.length} of {formsTotal})
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {selectedFormId === null ? (
        <EmptyState
          message="No Forms Available"
          description="Create a form before managing submission logs."
        />
      ) : (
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
                placeholder="Search by ID, IP, user-agent, or answer value..."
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
                <option value="all">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
                <option value="returned">Returned</option>
              </select>
            </div>
          </div>

          {/* Submissions results grid list */}
          {isLoadingSubmissions ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : submissions.length === 0 ? (
            <EmptyState
              message="No Submissions Found"
              description="No logs matched your search/filter query criteria."
            />
          ) : (
            <div className="space-y-3">
              {/* Desktop Table View */}
              <SubmissionsTable
                submissions={submissions}
                onViewDetails={(subId) => navigate(`/submissions/${subId}`)}
              />

              {/* Mobile Cards View */}
              {submissions.map((sub) => (
                <SubmissionCard
                  key={sub.id}
                  submission={sub}
                  onViewDetails={(subId) => navigate(`/submissions/${subId}`)}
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
      )}
    </div>
  );
};
export default SubmissionsPage;
