import { useState } from 'react';
import { Mail, CheckCircle2 } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import { EditorialLayout } from '../components/EditorialLayout';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await apiRequest<{ message: string }>('/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSentMessage(res.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.details || {});
      } else {
        setError('Could not send your message. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EditorialLayout sidebarLocation="Editorial Desk" sidebarCoordinates="Poste Restante">
      <section className="mx-auto max-w-xl px-6 py-10">
        <div className="text-center">
          <div className="mx-auto w-11 h-11 rounded-full bg-[#C6DDF5] text-[#3B72CB] flex items-center justify-center">
            <Mail className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-serif-editorial text-3xl sm:text-[40px] font-semibold text-[#6E5744]">
            Write to the editors
          </h1>
          <p className="mt-2 text-sm text-[#7D6A5A]">
            Story pitches, route corrections, photography inquiries, or a simple hello from the road.
          </p>
        </div>

        {sentMessage ? (
          <div
            role="status"
            className="mt-10 rounded-3xl bg-white border border-[#C6DDF5] p-8 text-center shadow-xs animate-fade-up"
          >
            <CheckCircle2 className="w-10 h-10 text-[#3B72CB] mx-auto" aria-hidden="true" />
            <h2 className="mt-3 font-serif-editorial text-2xl font-semibold text-[#4F3D2F]">
              Message received
            </h2>
            <p className="mt-2 text-sm text-[#7D6A5A]">{sentMessage}</p>
            <button
              type="button"
              onClick={() => setSentMessage(null)}
              className="mt-6 rounded-full bg-[#4F3D2F] px-5 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#3A2C21]"
            >
              Send another note
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-9 rounded-3xl bg-white border border-[#E6DFD3] p-6 sm:p-8 shadow-xs space-y-5"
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
              <label htmlFor="contact-name" className="block text-xs font-semibold text-[#5C4636]">
                Your name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Wanderer"
                className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
              />
              {fieldErrors.name?.[0] && (
                <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.name[0]}</p>
              )}
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-semibold text-[#5C4636]">
                Email address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
              />
              {fieldErrors.email?.[0] && (
                <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.email[0]}</p>
              )}
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#5C4636]">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Pitch: Autumn rail across northern Honshu"
                className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
              />
              {fieldErrors.subject?.[0] && (
                <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.subject[0]}</p>
              )}
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-[#5C4636]">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about the place, the season, and what stayed with you..."
                className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
              />
              {fieldErrors.message?.[0] && (
                <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.message[0]}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#3B72CB] py-2.5 text-sm font-semibold text-white hover:bg-[#2B59A6] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Sending note...' : 'Send Message'}
            </button>
          </form>
        )}
      </section>
    </EditorialLayout>
  );
}
