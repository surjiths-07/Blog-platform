import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EditorialLayout } from '../components/EditorialLayout';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (password.length < 8) {
      setFieldErrors({ password: ['Password must be at least 8 characters long.'] });
      return;
    }

    setSubmitting(true);
    try {
      await register({
        displayName: displayName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim(),
        password,
        location: location.trim(),
      });
      navigate('/profile', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.details || {});
      } else {
        setError('Could not create your account. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EditorialLayout showScenicRidge={false}>
      <section className="mx-auto max-w-md px-6 py-10">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C8A7A]">
            Join the Community
          </p>
          <h1 className="mt-2 font-serif-editorial text-3xl sm:text-[38px] font-semibold text-[#6E5744]">
            Start your travel journal
          </h1>
          <p className="mt-2 text-sm text-[#7D6A5A]">
            Create a writer profile to publish stories and comment on dispatches.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 rounded-3xl bg-white border border-[#E6DFD3] p-6 sm:p-8 shadow-xs space-y-4"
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
            <label htmlFor="reg-displayName" className="block text-xs font-semibold text-[#5C4636]">
              Display name
            </label>
            <input
              id="reg-displayName"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Elena Brooks"
              className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
            />
            {fieldErrors.displayName?.[0] && (
              <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.displayName[0]}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-username" className="block text-xs font-semibold text-[#5C4636]">
              Username
            </label>
            <input
              id="reg-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="elena_roams"
              className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
            />
            {fieldErrors.username?.[0] && (
              <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.username[0]}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-[#5C4636]">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena@example.com"
              className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
            />
            {fieldErrors.email?.[0] && (
              <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.email[0]}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-location" className="block text-xs font-semibold text-[#5C4636]">
              Home base <span className="font-normal text-[#9C8A7A]">(optional)</span>
            </label>
            <input
              id="reg-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lisbon, Portugal"
              className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-[#5C4636]">
              Password <span className="font-normal text-[#9C8A7A]">(min. 8 characters)</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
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
            {fieldErrors.password?.[0] && (
              <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.password[0]}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#3B72CB] py-2.5 text-sm font-semibold text-white hover:bg-[#2B59A6] disabled:opacity-60 transition-colors mt-2"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>

          <p className="text-center text-xs text-[#7D6A5A] pt-1">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#3B72CB] hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </EditorialLayout>
  );
}
