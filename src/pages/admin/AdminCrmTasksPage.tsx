import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  deleteCrmActivity,
  getCrmActivities,
  updateCrmActivity,
} from '../../services/crmService';
import type { CrmActivity } from '../../types/store';

type TaskFilter = 'open' | 'overdue' | 'completed' | 'all';

export function AdminCrmTasksPage() {
  const { isAdmin } = useAdminAuth();

  const [filter, setFilter] = useState<TaskFilter>('open');
  const [activities, setActivities] = useState<CrmActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCrmActivities({
        type: filter === 'all' ? 'all' : 'task',
        completed:
          filter === 'open' || filter === 'overdue'
            ? 'false'
            : filter === 'completed'
              ? 'true'
              : 'all',
        overdue: filter === 'overdue' ? 'true' : 'all',
        limit: 50,
      });
      setActivities(res.activities);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load CRM tasks.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const handleToggle = async (act: CrmActivity) => {
    try {
      await updateCrmActivity(act._id, { completed: !act.completed });
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update task.');
    }
  };

  const handleDelete = async (act: CrmActivity) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete "${act.subject}"?`)) return;
    try {
      await deleteCrmActivity(act._id);
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete activity.');
    }
  };

  const now = Date.now();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
        Tasks &amp; Activity
      </h1>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'open', label: 'Open tasks' },
            { key: 'overdue', label: 'Overdue' },
            { key: 'completed', label: 'Completed' },
            { key: 'all', label: 'All activity' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === tab.key
                ? 'bg-[#0070B8] text-white'
                : 'border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F5F7FA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded bg-[#F5F7FA]" />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#475569]">
          No items match this filter.
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white">
          {activities.map((a) => {
            const cust =
              typeof a.customer === 'object' && a.customer !== null ? a.customer : null;
            const isOverdue =
              a.type === 'task' &&
              !a.completed &&
              a.dueDate &&
              new Date(a.dueDate).getTime() < now;
            return (
              <div
                key={a._id}
                className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-[#F5F7FA]/60"
              >
                <div className="flex items-start gap-3">
                  {a.type === 'task' && (
                    <button
                      type="button"
                      onClick={() => void handleToggle(a)}
                      aria-label={a.completed ? 'Mark task incomplete' : 'Mark task complete'}
                      className="mt-0.5 cursor-pointer"
                    >
                      <CheckCircle2
                        className={`h-5 w-5 ${
                          a.completed ? 'text-emerald-600' : 'text-[#CBD5E1] hover:text-[#0070B8]'
                        }`}
                      />
                    </button>
                  )}
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        a.type === 'task' && a.completed
                          ? 'text-[#64748B] line-through'
                          : 'text-[#0F172A]'
                      }`}
                    >
                      {a.subject}
                    </p>
                    {a.body && <p className="mt-0.5 text-xs text-[#475569]">{a.body}</p>}
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                      <span className="rounded bg-[#F5F7FA] px-1.5 py-0.5 font-medium capitalize text-[#334155]">
                        {a.type.replace('_', ' ')}
                      </span>
                      {cust && (
                        <Link
                          to={`/admin/crm/customers?selected=${cust._id}`}
                          className="font-medium text-[#0070B8] hover:underline"
                        >
                          {cust.name}
                        </Link>
                      )}
                      <span>by {a.authorName}</span>
                      {a.dueDate && (
                        <span className={isOverdue ? 'font-semibold text-red-700' : ''}>
                          Due {new Date(a.dueDate).toLocaleDateString()}
                          {isOverdue ? ' (Overdue)' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(a)}
                    aria-label={`Delete ${a.subject}`}
                    className="rounded p-1.5 text-[#94A3B8] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
