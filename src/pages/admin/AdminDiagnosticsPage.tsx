import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Database,
  Play,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { getAdminDiagnostics } from '../../services/adminService';
import type { SystemDiagnosticsData } from '../../types/store';
import { Button } from '../../components/ui/Button';

interface ProbeResult {
  label: string;
  url: string;
  expectedStatus: number;
  actualStatus: number | null;
  durationMs: number;
  ok: boolean;
}

const PROBE_TARGETS = [
  { label: 'Health check', url: '/api/v1/health', expectedStatus: 200 },
  { label: 'Public categories', url: '/api/v1/categories', expectedStatus: 200 },
  { label: 'Public products', url: '/api/v1/products?limit=1', expectedStatus: 200 },
  { label: 'Public CMS content', url: '/api/v1/content', expectedStatus: 200 },
  { label: 'Payment config', url: '/api/v1/payments/config', expectedStatus: 200 },
  { label: 'Optional session probe', url: '/api/v1/auth/session', expectedStatus: 200 },
  { label: 'Authenticated /me', url: '/api/v1/auth/me', expectedStatus: 200 },
  { label: 'Admin dashboard', url: '/api/v1/admin/dashboard', expectedStatus: 200 },
  { label: 'Admin users', url: '/api/v1/admin/users', expectedStatus: 200 },
  { label: '404 notFoundHandler', url: '/api/v1/diagnostics-nonexistent-check', expectedStatus: 404 },
  { label: 'Product 404 handler', url: '/api/v1/products/nonexistent-slug-probe', expectedStatus: 404 },
];

export function AdminDiagnosticsPage() {
  const { isAdmin } = useAdminAuth();
  const [data, setData] = useState<SystemDiagnosticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [probing, setProbing] = useState(false);
  const [probes, setProbes] = useState<ProbeResult[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminDiagnostics();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load system diagnostics (admin role required).'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void load();
    } else {
      setLoading(false);
      setError('Diagnostics require an admin account.');
    }
  }, [isAdmin, load]);

  const runLiveProbes = async () => {
    setProbing(true);
    const results: ProbeResult[] = [];
    for (const target of PROBE_TARGETS) {
      const start = performance.now();
      try {
        const res = await fetch(target.url, { credentials: 'include' });
        const durationMs = Math.round(performance.now() - start);
        results.push({
          label: target.label,
          url: target.url,
          expectedStatus: target.expectedStatus,
          actualStatus: res.status,
          durationMs,
          ok: res.status === target.expectedStatus,
        });
      } catch {
        results.push({
          label: target.label,
          url: target.url,
          expectedStatus: target.expectedStatus,
          actualStatus: null,
          durationMs: Math.round(performance.now() - start),
          ok: false,
        });
      }
    }
    setProbes(results);
    setProbing(false);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded bg-white" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-lg border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
        <AlertCircle
          className="mx-auto h-7 w-7 text-[#0070B8]"
          aria-hidden="true"
        />
        <h1 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
          Diagnostics unavailable
        </h1>
        <p className="mt-1 text-sm text-[#475569]">{error}</p>
        {isAdmin && (
          <Button onClick={() => void load()} className="mt-5">
            Retry
          </Button>
        )}
      </div>
    );
  }

  const passedCount = probes.filter((p) => p.ok).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            System & Middleware Diagnostics
          </h1>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh stats</span>
          </Button>
          <Button
            size="sm"
            disabled={probing}
            onClick={() => void runLiveProbes()}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{probing ? 'Running checks…' : 'Run live API checks'}</span>
          </Button>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              MongoDB
            </span>
            <Database className="h-4 w-4 text-[#0070B8]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold capitalize text-[#0F172A]">
            {data.database.status}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#475569]">
            {data.database.host}/{data.database.name} · ping{' '}
            {data.database.pingMs !== null ? `${data.database.pingMs} ms` : '—'}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              API Server
            </span>
            <Activity className="h-4 w-4 text-[#0070B8]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F172A]">
            {data.server.uptimeSeconds}s up
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#475569]">
            {data.server.nodeVersion} · {data.server.environment} ·{' '}
            {data.server.memoryHeapUsedMb} MB heap
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Cloudinary
            </span>
            <ShieldCheck className="h-4 w-4 text-[#0070B8]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#0F172A]">
            {data.cloudinary.configured ? 'Configured' : 'Not configured'}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            {data.cloudinary.cloudName
              ? `Cloud: ${data.cloudinary.cloudName}`
              : 'Set env vars in server/.env'}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Razorpay
            </span>
            <CreditCard className="h-4 w-4 text-[#0070B8]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#0F172A]">
            {data.razorpay?.mode === 'live' ? 'Live' : 'Mock (Offline)'}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            {data.razorpay
              ? `Key ID: ${data.razorpay.hasKeyId ? 'Yes' : 'No'} · Secret: ${data.razorpay.hasKeySecret ? 'Yes' : 'No'} · Webhook: ${data.razorpay.hasWebhookSecret ? 'Yes' : 'No'}`
              : 'Set Razorpay credentials in server/.env'}
          </p>
        </div>
      </div>

      {/* Live Probe Results */}
      {probes.length > 0 && (
        <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Live API Check Results
            </h2>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold tabular-nums text-emerald-800">
              {passedCount} / {probes.length} passed
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  <th className="px-6 py-3">Check</th>
                  <th className="px-6 py-3">Endpoint</th>
                  <th className="px-6 py-3">Expected</th>
                  <th className="px-6 py-3">Actual</th>
                  <th className="px-6 py-3">Latency</th>
                  <th className="px-6 py-3 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {probes.map((p) => (
                  <tr key={p.url}>
                    <td className="px-6 py-3 font-medium text-[#0F172A]">
                      {p.label}
                    </td>
                    <td className="px-6 py-3 font-mono text-xs text-[#475569]">
                      {p.url}
                    </td>
                    <td className="px-6 py-3 tabular-nums text-[#475569]">
                      {p.expectedStatus}
                    </td>
                    <td className="px-6 py-3 font-semibold tabular-nums text-[#0F172A]">
                      {p.actualStatus ?? 'ERR'}
                    </td>
                    <td className="px-6 py-3 tabular-nums text-[#475569]">
                      {p.durationMs} ms
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
                          p.ok
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {p.ok ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{p.ok ? 'PASS' : 'FAIL'}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Collection Counts */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-6">
        <h2 className="font-display text-base font-bold text-[#0F172A]">
          MongoDB Collection Counts
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {Object.entries(data.database.collections).map(([name, count]) => (
            <div
              key={name}
              className="rounded-md border border-[#E2E8F0] bg-[#F5F7FA] px-4 py-3"
            >
              <p className="text-xs font-medium capitalize text-[#64748B]">
                {name}
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0F172A]">
                {count}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Active Middlewares */}
      <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-6 py-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Active Express Middlewares ({data.middlewares.length})
          </h2>
        </div>
        <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] md:grid-cols-2 md:divide-y-0">
          {data.middlewares.map((mw) => (
            <div
              key={mw.name}
              className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-6 py-3.5"
            >
              <div>
                <p className="font-mono text-xs font-semibold text-[#0F172A]">
                  {mw.name}
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {mw.description}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-emerald-800">
                {mw.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Controllers Inventory */}
      <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-6 py-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Registered Routes & Controllers ({data.controllers.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <th className="px-6 py-3">Group</th>
                <th className="px-6 py-3">Method</th>
                <th className="px-6 py-3">Path</th>
                <th className="px-6 py-3">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.controllers.map((ctrl) => (
                <tr key={`${ctrl.method}-${ctrl.path}`}>
                  <td className="px-6 py-2.5 text-xs font-semibold text-[#0070B8]">
                    {ctrl.group}
                  </td>
                  <td className="px-6 py-2.5 font-mono text-xs text-[#0F172A]">
                    {ctrl.method}
                  </td>
                  <td className="px-6 py-2.5 font-mono text-xs text-[#475569]">
                    {ctrl.path}
                  </td>
                  <td className="px-6 py-2.5 text-xs text-[#475569]">
                    {ctrl.access}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
