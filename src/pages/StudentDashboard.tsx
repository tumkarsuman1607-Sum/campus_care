import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  MessageSquareText,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { fetchStudentComplaints } from '../lib/api';
import {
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

interface StudentDashboardProps {
  token: string;
  user: UserProfile;
  onOpenSubmitForm: () => void;
  onSessionExpired: () => void;
}

const RESOLUTION_STAGES: ComplaintStatus[] = ['Pending', 'In Progress', 'Resolved'];

export function StudentDashboard({
  token,
  user,
  onOpenSubmitForm,
  onSessionExpired,
}: StudentDashboardProps) {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [stats, setStats] = useState<ComplaintStats>({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
  });
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(
    async (isBackground = false) => {
      if (!isBackground) setLoading(true);
      else setRefreshing(true);
      setErrorMsg(null);
      try {
        const res = await fetchStudentComplaints(token);
        setComplaints(res.complaints);
        setStats(res.stats);
        setSelectedComplaint((prev) =>
          prev ? res.complaints.find((c) => c.id === prev.id) || null : null
        );
      } catch (err) {
        if (err instanceof Error && err.message.includes('Session')) {
          onSessionExpired();
          return;
        }
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load complaints.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, onSessionExpired]
  );

  useEffect(() => {
    void loadData(false);
    const interval = window.setInterval(() => {
      void loadData(true);
    }, 15000);
    return () => window.clearInterval(interval);
  }, [loadData]);

  const filteredComplaints = useMemo(() => {
    if (statusFilter === 'All') return complaints;
    return complaints.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  const activeStageIndex = selectedComplaint
    ? RESOLUTION_STAGES.indexOf(selectedComplaint.status)
    : 0;

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900">
            Student Grievance Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-700">{user.fullName}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-600">{user.usn}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span>{user.department}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.98] rounded-xl shadow-xs transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 text-slate-500 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onOpenSubmitForm}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.98] rounded-xl shadow-xs transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Submit Complaint</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <section aria-label="Complaint summary metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-8">
        <div className="surface-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs sm:text-sm font-medium text-slate-500">Total Complaints</div>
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

      {/* Filter Bar + Complaints List */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            Submitted Grievances
          </h2>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100/90 border border-slate-200/70 rounded-xl self-start sm:self-auto">
            {(['All', ...COMPLAINT_STATUSES] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-12 bg-slate-100 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-base font-semibold text-slate-900">
              {complaints.length === 0
                ? 'No complaints submitted yet'
                : `No ${statusFilter} complaints`}
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mt-1.5 mb-5 leading-relaxed">
              {complaints.length === 0
                ? 'Submit your first campus grievance to track departmental action and official officer remarks.'
                : 'Switch the status filter above or submit a new complaint.'}
            </p>
            {complaints.length === 0 && (
              <button
                type="button"
                onClick={onOpenSubmitForm}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.98] rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Submit First Complaint</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/75 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6 whitespace-nowrap">Ticket ID</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Priority</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Updated</th>
                  <th className="py-3.5 px-6 text-right whitespace-nowrap">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredComplaints.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 transition-colors duration-150"
                  >
                    <td className="py-4 px-6 font-mono text-xs font-medium text-slate-600 whitespace-nowrap tabular-nums">
                      {item.ticketCode}
                    </td>
                    <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-4 px-4 max-w-md">
                      <div className="font-medium text-slate-900 line-clamp-1">
                        {item.title}
                      </div>
                      {item.adminRemarks && (
                        <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 line-clamp-1">
                          <MessageSquareText
                            className="w-3.5 h-3.5 text-blue-700 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.adminRemarks}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <PriorityIndicator priority={item.priority} />
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusIndicator status={item.status} />
                    </td>
                    <td className="py-4 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                      {formatPortalDate(item.updatedAt)}
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedComplaint(item)}
                        className="px-3 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50/80 hover:bg-blue-100 active:scale-[0.98] rounded-lg transition-all duration-150 cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Complaint Detail & Official Remarks Modal */}
      {selectedComplaint && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="complaint-detail-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {selectedComplaint.ticketCode} · {selectedComplaint.category}
                </div>
                <h3
                  id="complaint-detail-title"
                  className="text-lg font-bold text-slate-900 mt-1"
                >
                  {selectedComplaint.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                aria-label="Close complaint details"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Clean 3-Stage Resolution Timeline */}
            <div className="py-4 border-b border-slate-200">
              <div className="grid grid-cols-3 gap-2">
                {RESOLUTION_STAGES.map((stage, idx) => {
                  const completed = idx <= activeStageIndex;
                  const isCurrent = idx === activeStageIndex;
                  return (
                    <div key={stage} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          completed
                            ? selectedComplaint.status === 'Resolved'
                              ? 'bg-emerald-600'
                              : selectedComplaint.status === 'In Progress'
                                ? 'bg-sky-600'
                                : 'bg-amber-500'
                            : 'bg-slate-200'
                        }`}
                      />
                      <div
                        className={`text-xs font-medium ${
                          isCurrent
                            ? 'text-slate-900'
                            : completed
                              ? 'text-slate-600'
                              : 'text-slate-400'
                        }`}
                      >
                        {stage}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-200 text-sm">
              <div>
                <div className="text-xs text-slate-500 mb-1">Status</div>
                <StatusIndicator status={selectedComplaint.status} />
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Priority</div>
                <PriorityIndicator priority={selectedComplaint.priority} />
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Filed On</div>
                <div className="text-slate-800 tabular-nums">
                  {formatPortalDate(selectedComplaint.createdAt)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Last Updated</div>
                <div className="text-slate-800 tabular-nums">
                  {formatPortalDate(selectedComplaint.updatedAt)}
                </div>
              </div>
            </div>

            <div className="py-5 space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Complaint Description
                </h4>
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {selectedComplaint.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Official Admin Resolution Remarks
                </h4>
                {selectedComplaint.adminRemarks ? (
                  <p className="text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed whitespace-pre-wrap">
                    {selectedComplaint.adminRemarks}
                  </p>
                ) : (
                  <p className="text-sm text-slate-500 italic">
                    No administrative remarks added yet. Your complaint is queued for review.
                  </p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] rounded-xl transition-all duration-150 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
