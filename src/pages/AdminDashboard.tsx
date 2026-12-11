import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { fetchAdminComplaints, updateAdminComplaint } from '../lib/api';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  type ComplaintRecord,
  type ComplaintStats,
  type ComplaintStatus,
  type UserProfile,
} from '../types/portal';
import {
  formatPortalDate,
  PriorityIndicator,
  StatusIndicator,
} from '../components/StatusIndicator';

interface AdminDashboardProps {
  token: string;
  user: UserProfile;
  onSessionExpired: () => void;
}

export function AdminDashboard({
  token,
  user,
  onSessionExpired,
}: AdminDashboardProps) {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [stats, setStats] = useState<ComplaintStats>({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Resolution modal state
  const [editingItem, setEditingItem] = useState<ComplaintRecord | null>(null);
  const [editStatus, setEditStatus] = useState<ComplaintStatus>('Pending');
  const [editRemarks, setEditRemarks] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadComplaints = useCallback(
    async (isBackground = false) => {
      if (!isBackground) setLoading(true);
      else setRefreshing(true);
      setErrorMsg(null);
      try {
        const res = await fetchAdminComplaints(token, {
          search: searchQuery,
          category: categoryFilter,
          priority: priorityFilter,
          status: statusFilter,
        });
        setComplaints(res.complaints);
        setStats(res.stats);
      } catch (err) {
        if (err instanceof Error && err.message.includes('Session')) {
          onSessionExpired();
          return;
        }
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load complaints.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, searchQuery, categoryFilter, priorityFilter, statusFilter, onSessionExpired]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadComplaints(false);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadComplaints]);

  function openManageModal(item: ComplaintRecord) {
    setEditingItem(item);
    setEditStatus(item.status);
    setEditRemarks(item.adminRemarks);
    setModalError(null);
  }

  async function handleSaveUpdate(e: FormEvent) {
    e.preventDefault();
    if (!editingItem) return;
    setSavingUpdate(true);
    setModalError(null);

    try {
      await updateAdminComplaint(token, editingItem.id, {
        status: editStatus,
        adminRemarks: editRemarks,
      });
      setEditingItem(null);
      await loadComplaints(true);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Failed to update complaint.'
      );
    } finally {
      setSavingUpdate(false);
    }
  }

  function resetFilters() {
    setSearchQuery('');
    setCategoryFilter('');
    setPriorityFilter('');
    setStatusFilter('');
  }

  const hasActiveFilters = Boolean(
    searchQuery || categoryFilter || priorityFilter || statusFilter
  );

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900">
            Admin Grievance Console
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-700">{user.fullName}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span>{user.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadComplaints(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.98] rounded-xl shadow-xs transition-all duration-150 whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw
            className={`w-4 h-4 text-slate-500 ${refreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* Overall Statistics Strip */}
      <section aria-label="Overall grievance statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-8">
        <div className="surface-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs sm:text-sm font-medium text-slate-500">Total Grievances</div>
            <div className="text-3xl font-bold text-slate-900 tabular-nums mt-2.5 tracking-tight">
              {stats.total}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs sm:text-sm font-medium text-amber-700">Pending Review</div>
            <div className="text-3xl font-bold text-slate-900 tabular-nums mt-2.5 tracking-tight">
              {stats.pending}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs sm:text-sm font-medium text-sky-700">In Progress</div>
            <div className="text-3xl font-bold text-slate-900 tabular-nums mt-2.5 tracking-tight">
              {stats.inProgress}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs sm:text-sm font-medium text-emerald-700">Resolved</div>
            <div className="text-3xl font-bold text-slate-900 tabular-nums mt-2.5 tracking-tight">
              {stats.resolved}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Search & Multi-Facet Filter Bar + Data Table */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200/80 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search complaints by ticket, student name, USN, or title"
                placeholder="Search ticket ID, USN, student, or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
              >
                <option value="">All Categories</option>
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
              >
                <option value="">All Priorities</option>
                {COMPLAINT_PRIORITIES.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
              >
                <option value="">All Statuses</option>
                {COMPLAINT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="tabular-nums">
              Showing {complaints.length} matching {complaints.length === 1 ? 'record' : 'records'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-blue-800 hover:underline cursor-pointer"
              >
                Clear All Filters
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-12 bg-slate-100 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-base font-semibold text-slate-900">
              No complaints match your filters
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 mb-5">
              Adjust your search keyword or reset the category, priority, and status filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.98] rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/75 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6 whitespace-nowrap">Ticket ID</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Student</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3.5 px-4">Title</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Priority</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Filed</th>
                  <th className="py-3.5 px-6 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {complaints.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 transition-colors duration-150"
                  >
                    <td className="py-4 px-6 font-mono text-xs font-medium text-slate-600 whitespace-nowrap tabular-nums">
                      {item.ticketCode}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-900">
                        {item.studentName}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        {item.studentUsn || 'N/A'} · {item.studentDepartment}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <div className="font-medium text-slate-900 truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {item.adminRemarks || item.description}
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <PriorityIndicator priority={item.priority} />
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusIndicator status={item.status} />
                    </td>
                    <td className="py-4 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                      {formatPortalDate(item.createdAt)}
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openManageModal(item)}
                        className="px-3 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50/80 hover:bg-blue-100 active:scale-[0.98] rounded-lg transition-all duration-150 cursor-pointer"
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Admin Update Status & Official Remarks Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-update-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {editingItem.ticketCode} · {editingItem.category}
                </div>
                <h3
                  id="admin-update-title"
                  className="text-lg font-bold text-slate-900 mt-1"
                >
                  {editingItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Close update modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 border-b border-slate-200 text-sm space-y-2">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="font-medium text-slate-800">{editingItem.studentName}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {editingItem.studentUsn}
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span>{editingItem.studentDepartment}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <PriorityIndicator priority={editingItem.priority} />
              </div>
              <p className="text-slate-800 leading-relaxed whitespace-pre-wrap pt-1">
                {editingItem.description}
              </p>
            </div>

            <form onSubmit={handleSaveUpdate} className="pt-5 space-y-5">
              {modalError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {modalError}
                </div>
              )}

              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Resolution Status
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100/90 border border-slate-200/70 rounded-xl">
                  {COMPLAINT_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditStatus(st)}
                      className={`py-2 text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                        editStatus === st
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="admin-remarks-input"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Official Resolution Remarks
                  </label>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {editRemarks.length}/1000
                  </span>
                </div>
                <textarea
                  id="admin-remarks-input"
                  rows={4}
                  maxLength={1000}
                  placeholder="Enter action taken, assigned maintenance team, or resolution details visible to the student..."
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.98] rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUpdate}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.98] disabled:opacity-60 rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
                >
                  {savingUpdate ? 'Saving...' : 'Save Resolution Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
