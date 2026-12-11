import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { submitStudentComplaint } from '../lib/api';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  type ComplaintCategory,
  type ComplaintPriority,
  type UserProfile,
} from '../types/portal';

interface SubmitComplaintPageProps {
  token: string;
  user: UserProfile;
  onCancel: () => void;
  onSuccess: () => void;
  onSessionExpired: () => void;
}

export function SubmitComplaintPage({
  token,
  user,
  onCancel,
  onSuccess,
  onSessionExpired,
}: SubmitComplaintPageProps) {
  const [category, setCategory] = useState<ComplaintCategory>('Academics');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      await submitStudentComplaint(token, {
        category,
        priority,
        title,
        description,
      });
      onSuccess();
    } catch (err) {
      if (err instanceof Error && err.message.includes('Session')) {
        onSessionExpired();
        return;
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit complaint.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="max-w-[820px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to My Dashboard</span>
      </button>

      <section className="surface-card rounded-2xl p-6 sm:p-9">
        <div className="pb-6 border-b border-slate-200/80 mb-6">
          <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900">
            Submit a Campus Complaint
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 flex flex-wrap items-center gap-2">
            <span>Filing as <strong className="font-medium text-slate-800">{user.fullName}</strong></span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{user.usn}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span>{user.department}</span>
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="complaint-category"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Category
              </label>
              <select
                id="complaint-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Priority Level
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100/90 border border-slate-200/70 rounded-xl">
                {COMPLAINT_PRIORITIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    className={`py-2 text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                      priority === level
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="complaint-title"
                className="block text-sm font-medium text-slate-700"
              >
                Complaint Title
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {title.length}/150
              </span>
            </div>
            <input
              id="complaint-title"
              type="text"
              required
              minLength={5}
              maxLength={150}
              placeholder="e.g., Wi-Fi access point outage in 3rd Floor CSE Lab"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="complaint-description"
                className="block text-sm font-medium text-slate-700"
              >
                Detailed Description
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {description.length}/2000
              </span>
            </div>
            <textarea
              id="complaint-description"
              required
              minLength={15}
              maxLength={2000}
              rows={5}
              placeholder="Include exact building/block, room number, time of occurrence, and any steps already taken."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
            />
          </div>

          <div className="pt-5 border-t border-slate-200/80 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.98] rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.98] disabled:opacity-60 rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Grievance'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
