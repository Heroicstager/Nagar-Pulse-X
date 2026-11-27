import { ArrowLeft, KeyRound, LockKeyhole, ShieldCheck, UserCheck, Users } from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export const AuthPage: React.FC = () => {
  const {
    navigate,
    loginWithCredentials,
    registerAccount,
    claimAdminAccount,
    loginDemoPersona,
    adminStatus,
    user,
  } = useApp();
  const [mode, setMode] = useState<'login' | 'register' | 'claim-admin'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithCredentials(email, password);
        navigate('dashboard');
      } else if (mode === 'register') {
        await registerAccount(name, email, password);
        navigate('dashboard');
      } else {
        await claimAdminAccount({ name, email, password, passcode: passcode || undefined });
        navigate('admin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication error.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (persona: 'citizen' | 'analyst') => {
    setError(null);
    setBusy(true);
    try {
      await loginDemoPersona(persona);
      navigate('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setBusy(false);
    }
  };

  const adminClaimLocked = adminStatus?.adminConfigured === true;

  return (
    <div className="min-h-screen bg-[#050810] px-4 py-10 text-slate-100 flex flex-col items-center justify-center">
      <div className="w-full max-w-4xl">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Nagar Pulse X Home
        </button>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Credentials Form */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0B111E] p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">
                  {mode === 'login'
                    ? 'Sign In to Workspace'
                    : mode === 'register'
                    ? 'Create Citizen Account'
                    : 'Administrator Bootstrap'}
                </h1>
                <p className="mt-1 text-xs text-slate-400">
                  Protected by scrypt password hashing, token revocation, and HMAC session bearer tokens.
                </p>
              </div>
              <KeyRound className="h-5 w-5 text-cyan-400 shrink-0" />
            </div>

            <div className="mt-6 flex gap-1 rounded-xl bg-[#070B14] p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  mode === 'login' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  mode === 'register'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Register Citizen
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('claim-admin');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  mode === 'claim-admin'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Admin Setup
              </button>
            </div>

            {mode === 'claim-admin' && adminClaimLocked ? (
              <div className="mt-6 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-5 space-y-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-emerald-300">
                  <LockKeyhole className="h-4 w-4 shrink-0" />
                  <span>Administrator Account Already Claimed</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  First-run administrator bootstrap is permanently locked because a verified administrator account already exists. Please use the standard <strong>Sign In</strong> tab with your administrator email and password.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                >
                  Go to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
                {mode === 'claim-admin' && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200 leading-relaxed">
                    One-time setup: create the single verified Platform Administrator account. Once claimed, this endpoint locks automatically.
                  </div>
                )}

                {(mode === 'register' || mode === 'claim-admin') && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={mode === 'claim-admin' ? 'e.g. Chief Resilience Officer' : 'e.g. Rohan Sharma'}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.org"
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                    Password{' '}
                    {mode === 'claim-admin'
                      ? '(minimum 10 characters)'
                      : mode === 'register'
                      ? '(minimum 8 characters)'
                      : ''}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={mode === 'claim-admin' ? 10 : mode === 'register' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {mode === 'claim-admin' && adminStatus?.envPasscodeActive && (
                  <div>
                    <label htmlFor="auth-passcode" className="block text-xs font-medium text-slate-300">
                      Deployment Setup Passcode (ADMIN_PASSCODE)
                    </label>
                    <input
                      id="auth-passcode"
                      type="password"
                      required
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Enter server ADMIN_PASSCODE"
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className={`w-full rounded-xl py-3 text-sm font-semibold text-slate-950 transition-colors disabled:opacity-60 min-h-[44px] ${
                    mode === 'claim-admin'
                      ? 'bg-emerald-500 hover:bg-emerald-400'
                      : 'bg-cyan-500 hover:bg-cyan-400'
                  }`}
                >
                  {busy
                    ? 'Authenticating...'
                    : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                    ? 'Create Citizen Account'
                    : 'Claim Verified Administrator Account'}
                </button>
              </form>
            )}
          </div>

          {/* Non-Privileged Evaluation Demo Personas */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0B111E] p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-violet-300">
                Scoped Evaluation Sandboxes
              </div>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-white">
                Instant Demo Personas
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Launch a non-admin demonstration session immediately. Administrator privileges are strictly excluded from Demo Mode and require credentialed login.
              </p>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDemo('citizen')}
                  className="w-full text-left rounded-xl border border-slate-800 bg-[#080D1A] p-4 hover:border-cyan-500/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                      <Users className="h-4 w-4 text-cyan-400" />
                      Citizen Reporter
                    </span>
                    <span className="text-[11px] text-cyan-300">Demo Sandbox</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Submit photo issues, inspect City Domino chains, and track personal reports.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDemo('analyst')}
                  className="w-full text-left rounded-xl border border-slate-800 bg-[#080D1A] p-4 hover:border-violet-500/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                      <UserCheck className="h-4 w-4 text-violet-400" />
                      Urban Analyst
                    </span>
                    <span className="text-[11px] text-violet-300">Demo Sandbox</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Run intervention optimizer, approve repair plans, and update issue triage status.
                  </p>
                </button>

                <div className="rounded-xl border border-slate-800 bg-[#070B14] p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Administrator Security Policy
                    </span>
                    <span className="text-[11px] text-slate-400">Credentialed Only</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                    User registry and role management require a verified Administrator account created via one-time Admin Setup or standard Sign In.
                  </p>
                </div>
              </div>
            </div>

            {user && (
              <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                Currently signed in as <strong>{user.name}</strong> ({user.role}).
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

