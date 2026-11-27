import { Shield, ShieldAlert, Users } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { IssueStatus, UserProfile, UserRole } from '../types';
import { formatLocalTime, STATUS_META } from '../utils/formatters';

export const AdminPage: React.FC = () => {
  const {
    user,
    navigate,
    adminStatus,
    issues,
    auditLogs,
    savedInterventions,
    activeCity,
    apiFetch,
    refreshIssues,
    refreshGovernanceData,
  } = useApp();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isPrivileged = user?.role === 'admin' || user?.role === 'analyst';
  const isAdmin = user?.role === 'admin';

  const loadUsers = useCallback(async () => {
    if (!isAdmin) {
      setUsers([]);
      return;
    }
    const res = await apiFetch('/api/admin/users');
    if (res.ok) {
      const d = (await res.json()) as { users: UserProfile[] };
      setUsers(d.users || []);
    }
  }, [apiFetch, isAdmin]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleStatusChange = async (issueId: string, status: IssueStatus) => {
    setFeedback(null);
    const res = await apiFetch(`/api/admin/issues/${encodeURIComponent(issueId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await Promise.all([refreshIssues(), refreshGovernanceData()]);
      setFeedback(`Issue status updated to ${status} and recorded in audit trail.`);
    } else {
      const d = (await res.json()) as { error?: string };
      setFeedback(d.error || 'Failed to update status.');
    }
  };

  const handleRoleChange = async (targetUserId: string, role: UserRole) => {
    setFeedback(null);
    const res = await apiFetch(`/api/admin/users/${encodeURIComponent(targetUserId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      await Promise.all([loadUsers(), refreshGovernanceData()]);
      setFeedback(`Updated user role to ${role}.`);
    } else {
      const d = (await res.json()) as { error?: string };
      setFeedback(d.error || 'Only Admin role can modify user permissions.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-emerald-300">
            Governance, Moderation & Accountability
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            Admin Dashboard & Audit Trail
          </h1>
        </div>

        {!isAdmin && (
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 min-h-[42px] shrink-0 whitespace-nowrap"
          >
            <Shield className="h-4 w-4 text-emerald-400" />
            {adminStatus?.adminConfigured ? 'Sign In as Administrator' : 'Admin Setup & Sign In'}
          </button>
        )}
      </div>

      {!isPrivileged && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 flex items-start gap-3 text-xs text-amber-200">
          <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0" />
          <div>
            <div className="font-semibold text-white">Role-Based Access Protection Active</div>
            <p className="mt-1 text-slate-300">
              You can inspect the public Audit Trail and Saved Interventions below. Issue moderation requires an Urban Analyst or verified Administrator session, while user registry and role controls are restricted strictly to verified Administrators.
            </p>
          </div>
        </div>
      )}

      {user?.role === 'analyst' && (
        <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 flex items-start gap-3 text-xs text-cyan-100">
          <Shield className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            Signed in as <strong>Urban Analyst</strong>: issue status triage is enabled below, while the User Access Control registry remains locked to verified Administrator credentials.
          </div>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
          {feedback}
        </div>
      )}

      {/* ISSUE MODERATION QUEUE */}
      {isPrivileged && (
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 overflow-x-auto">
          <h2 className="font-display text-base font-semibold text-white mb-4">
            Issue Triage & Status Moderation
          </h2>
          <table className="w-full text-left text-xs border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-4 font-medium">Issue Title</th>
                <th className="py-2 pr-4 font-medium">Ward</th>
                <th className="py-2 pr-4 font-medium">Severity</th>
                <th className="py-2 font-medium">Moderation Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {issues.map((iss) => (
                <tr key={iss.id}>
                  <td className="py-3 pr-4 font-medium text-white">{iss.title}</td>
                  <td className="py-3 pr-4 text-slate-400">{iss.wardOrDistrict}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-amber-300">
                    {iss.severity}/5
                  </td>
                  <td className="py-3">
                    <select
                      aria-label={`Status for ${iss.title}`}
                      value={iss.status}
                      onChange={(e) =>
                        void handleStatusChange(iss.id, e.target.value as IssueStatus)
                      }
                      className="rounded-lg border border-slate-700 bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-100"
                    >
                      {(Object.keys(STATUS_META) as IssueStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* USER ROLE MANAGEMENT */}
      {user?.role === 'admin' && users.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 overflow-x-auto">
          <h2 className="font-display text-base font-semibold text-white mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-cyan-400" />
            User Access Control ({users.length} accounts)
          </h2>
          <table className="w-full text-left text-xs border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 font-medium">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium text-white">{u.name}</td>
                  <td className="py-3 pr-4 text-slate-400 font-mono">{u.email}</td>
                  <td className="py-3">
                    <select
                      aria-label={`Role for ${u.email}`}
                      value={u.role}
                      disabled={u.id === user.id}
                      onChange={(e) =>
                        void handleRoleChange(u.id, e.target.value as UserRole)
                      }
                      className="rounded-lg border border-slate-700 bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-100 disabled:opacity-60"
                    >
                      <option value="citizen">citizen</option>
                      <option value="analyst">analyst</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* IMMUTABLE AUDIT TRAIL */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-white">
            Immutable Governance Audit Trail ({auditLogs.length} events ·{' '}
            {savedInterventions.length} saved interventions)
          </h2>
        </div>
        <table className="w-full text-left text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="py-2 pr-4 font-medium">Timestamp</th>
              <th className="py-2 pr-4 font-medium">Actor</th>
              <th className="py-2 pr-4 font-medium">Action</th>
              <th className="py-2 font-medium">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {auditLogs.map((log) => (
              <tr key={log.id}>
                <td className="py-3 pr-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                  {formatLocalTime(log.createdAt, activeCity?.timezone)}
                </td>
                <td className="py-3 pr-4 text-slate-200 whitespace-nowrap">
                  {log.actorName} <span className="text-slate-500">({log.actorRole})</span>
                </td>
                <td className="py-3 pr-4 font-mono text-cyan-300 whitespace-nowrap">
                  {log.action}
                </td>
                <td className="py-3 text-slate-300">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
