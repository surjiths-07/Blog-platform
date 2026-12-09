import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EditorialLayout } from '../components/EditorialLayout';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/profile';

  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!emailOrUsername.trim() || !password) {
      setError('Please enter both your email/username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(emailOrUsername.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = () => {
    setEmailOrUsername('clara@roamreport.blog');
    setPassword('RoamPass123!');
    setError(null);
  };

  return (
    <EditorialLayout showScenicRidge={false}>
      <section className="mx-auto max-w-md px-6 py-10">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C8A7A]">
            Welcome Back
          </p>
          <h1 className="mt-2 font-serif-editorial text-3xl sm:text-[38px] font-semibold text-[#6E5744]">
            Sign in to your journal
          </h1>
          <p className="mt-2 text-sm text-[#7D6A5A]">
            Publish new travel stories, manage drafts, and join discussions.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 rounded-3xl bg-white border border-[#E6DFD3] p-6 sm:p-8 shadow-xs space-y-5"
        >
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E7B6AE] bg-[#FDF4F2] px-4 py-3 text-xs font-medium text-[#9B3B2E]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-identifier" className="block text-xs font-semibold text-[#5C4636]">
              Email or username
            </label>
            <input
              id="login-identifier"
              type="text"
              autoComplete="username"
              required
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              placeholder="clara@roamreport.blog"
              className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-[#5C4636]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] pl-3.5 pr-10 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8D7A6A] hover:text-[#4F3D2F]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#3B72CB] py-2.5 text-sm font-semibold text-white hover:bg-[#2B59A6] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="text-center text-xs text-[#7D6A5A]">
            New to The Roam Report?{' '}
            <Link to="/register" className="font-semibold text-[#3B72CB] hover:underline">
              Create an account
            </Link>
          </p>
        </form>

        {/* Demo Writer Quick-Fill */}
        <div className="mt-6 rounded-2xl bg-[#F4EFE6] border border-[#E6DFD3] p-4 text-center">
          <p className="text-xs font-semibold text-[#5C4636]">Demo Writer Account</p>
          <p className="mt-1 text-[11px] text-[#7D6A5A]">
            Email: <code className="font-mono text-[#4F3D2F]">clara@roamreport.blog</code> · Password:{' '}
            <code className="font-mono text-[#4F3D2F]">RoamPass123!</code>
          </p>
          <button
            type="button"
            onClick={fillDemoAccount}
            className="mt-2.5 rounded-full border border-[#D8CFC2] bg-white px-4 py-1 text-[11px] font-semibold text-[#4F3D2F] hover:border-[#3B72CB] hover:text-[#3B72CB]"
          >
            Fill demo credentials
          </button>
        </div>
      </section>
    </EditorialLayout>
  );
}
