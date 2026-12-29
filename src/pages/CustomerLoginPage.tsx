import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { Button } from '../components/ui/Button';

export function CustomerLoginPage() {
  const { customer, loading, login, register } = useCustomerAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTo = searchParams.get('redirect') || '/account';
  const safeRedirect = redirectTo.startsWith('/') && !redirectTo.startsWith('/admin')
    ? redirectTo
    : '/account';

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && customer) {
    return <Navigate to={safeRedirect} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          companyName: companyName.trim(),
        });
      }
      navigate(safeRedirect, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : mode === 'login'
            ? 'Could not sign in.'
            : 'Could not create account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-[1320px] items-center justify-center px-5 py-12 sm:px-8">
      <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-7">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          {mode === 'login' ? 'Sign in' : 'Create account'}
        </h1>
        <p className="mt-1.5 text-sm text-[#475569]">
          {mode === 'login'
            ? 'Auto-fill enquiry forms and track all quotes and payments.'
            : 'Save your details once and link any past enquiries made with the same email.'}
        </p>

        <div className="mt-5 grid grid-cols-2 rounded-md border border-[#E2E8F0] bg-[#F5F7FA] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded py-1.5 text-sm font-medium transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setEmail('');
              setPassword('');
              setError(null);
            }}
            className={`rounded py-1.5 text-sm font-medium transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Create account
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="cust-auth-name" className="mb-1 block text-xs font-medium text-[#334155]">
                  Full name *
                </label>
                <input
                  id="cust-auth-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cust-auth-company" className="mb-1 block text-xs font-medium text-[#334155]">
                    Company
                  </label>
                  <input
                    id="cust-auth-company"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cust-auth-phone" className="mb-1 block text-xs font-medium text-[#334155]">
                    Phone
                  </label>
                  <input
                    id="cust-auth-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="cust-auth-email" className="mb-1 block text-xs font-medium text-[#334155]">
              Email address *
            </label>
            <input
              id="cust-auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cust-auth-password" className="mb-1 block text-xs font-medium text-[#334155]">
              Password *
            </label>
            <input
              id="cust-auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={mode === 'register' ? 6 : 1}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </Button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
          <Link to="/enquiry" className="text-[#0070B8] hover:underline">
            Continue as guest
          </Link>
          <Link to="/admin/login" className="hover:text-[#0F172A]">
            Staff login
          </Link>
        </div>
      </div>
    </div>
  );
}
