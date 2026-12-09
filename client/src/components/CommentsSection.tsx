import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Pencil, Trash2, Check, X } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { CommentItem } from '../types';
import { formatEditorialDate } from './PostCard';

interface CommentsSectionProps {
  postId: number;
}

export function CommentsSection({ postId }: CommentsSectionProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newBody, setNewBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editBody, setEditBody] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    apiRequest<{ comments: CommentItem[] }>(`/posts/${postId}/comments`)
      .then((res) => {
        if (active) setComments(res.comments);
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof ApiError ? err.message : 'Unable to load comments.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [postId]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = newBody.trim();
    if (trimmed.length < 2) {
      setFormError('Please write at least 2 characters before posting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ comment: CommentItem }>(`/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: trimmed }),
      });
      setComments((prev) => [...prev, res.comment]);
      setNewBody('');
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not post comment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (comment: CommentItem) => {
    setEditingId(comment.id);
    setEditBody(comment.body);
    setActionError(null);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (commentId: number) => {
    setActionError(null);
    const trimmed = editBody.trim();
    if (trimmed.length < 2) {
      setActionError('Comment must be at least 2 characters.');
      return;
    }
    setEditSaving(true);
    try {
      const res = await apiRequest<{ comment: CommentItem }>(`/comments/${commentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ body: trimmed }),
      });
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.comment : c)));
      setEditingId(null);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not update comment.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async (commentId: number) => {
    setActionError(null);
    try {
      await apiRequest(`/comments/${commentId}`, { method: 'DELETE' });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not delete comment.');
    }
  };

  return (
    <section aria-labelledby="comments-heading" className="mt-14 pt-10 border-t border-dotted border-[#D6CEC2]">
      <div className="flex items-center justify-between gap-4">
        <h2
          id="comments-heading"
          className="font-serif-editorial text-2xl font-semibold text-[#4F3D2F] flex items-center gap-2.5"
        >
          <MessageSquare className="w-5 h-5 text-[#3B72CB]" aria-hidden="true" />
          Field Notes & Discussion
          <span className="text-sm font-sans-editorial font-medium text-[#8D7A6A]">
            ({comments.length})
          </span>
        </h2>
      </div>

      {/* Add Comment Form or Guest Sign-in Callout */}
      <div className="mt-6">
        {user ? (
          <form onSubmit={handleAddComment} className="rounded-2xl bg-white border border-[#E6DFD3] p-5 shadow-xs">
            <label htmlFor="new-comment" className="block text-xs font-semibold uppercase tracking-wider text-[#7D6A5A]">
              Leave a note as {user.displayName}
            </label>
            <textarea
              id="new-comment"
              rows={3}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Share a memory, route tip, or reflection from this story..."
              maxLength={2000}
              className="mt-2.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] placeholder:text-[#A89889] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
            />
            {formError && (
              <p role="alert" className="mt-2 text-xs font-medium text-[#9B3B2E]">
                {formError}
              </p>
            )}
            <div className="mt-3 flex items-center justify-between gap-4">
              <span className="text-[11px] text-[#9C8A7A]">
                {newBody.length}/2000 characters
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-[#3B72CB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2B59A6] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Posting...' : 'Post Comment'}
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-2xl bg-[#F4EFE6] border border-[#E6DFD3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#4F3D2F]">
                Join the conversation
              </p>
              <p className="text-xs text-[#7D6A5A] mt-0.5">
                Sign in or create an account to leave field notes and reply to writers.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/login"
                className="rounded-full border border-[#D8CFC2] bg-white px-4 py-1.5 text-xs font-semibold text-[#4F3D2F] hover:bg-[#FAF8F4]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[#4F3D2F] px-4 py-1.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#3A2C21]"
              >
                Create account
              </Link>
            </div>
          </div>
        )}
      </div>

      {actionError && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[#E7B6AE] bg-[#FDF4F2] px-4 py-2.5 text-xs font-medium text-[#9B3B2E]"
        >
          {actionError}
        </div>
      )}

      {/* Comment List */}
      <div className="mt-8 space-y-4">
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2].map((n) => (
              <div key={n} className="rounded-2xl bg-white/70 border border-[#E6DFD3] p-5">
                <div className="h-3.5 w-32 rounded bg-[#E8E2D7]" />
                <div className="mt-3 h-3 w-full rounded bg-[#E8E2D7]" />
                <div className="mt-1.5 h-3 w-3/4 rounded bg-[#E8E2D7]" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <p className="text-sm text-[#9B3B2E]">{loadError}</p>
        ) : comments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CEC2] py-10 px-6 text-center">
            <p className="font-serif-editorial text-lg text-[#5C4636]">
              No field notes yet
            </p>
            <p className="mt-1 text-xs text-[#8D7A6A]">
              Be the first reader to share a reflection on this story.
            </p>
          </div>
        ) : (
          comments.map((comment) => {
            const isOwner = user?.id === comment.author.id;
            const isEditing = editingId === comment.id;

            return (
              <article
                key={comment.id}
                className="rounded-2xl bg-white border border-[#E6DFD3] p-5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {comment.author.avatarUrl ? (
                      <img
                        src={comment.author.avatarUrl}
                        alt={comment.author.displayName}
                        className="w-9 h-9 rounded-full object-cover border border-[#E6DFD3]"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#C6DDF5] text-[#2B59A6] flex items-center justify-center text-xs font-bold">
                        {comment.author.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <Link
                        to={`/authors/${comment.author.username}`}
                        className="text-sm font-semibold text-[#4F3D2F] hover:text-[#3B72CB] hover:underline"
                      >
                        {comment.author.displayName}
                      </Link>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8D7A6A]">
                        <time dateTime={comment.createdAt}>
                          {formatEditorialDate(comment.createdAt)}
                        </time>
                        {comment.isEdited && <span>· edited</span>}
                      </div>
                    </div>
                  </div>

                  {isOwner && !isEditing && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(comment)}
                        aria-label="Edit comment"
                        className="p-1.5 rounded-lg text-[#7D6A5A] hover:bg-[#FAF8F4] hover:text-[#3B72CB] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {confirmDeleteId === comment.id ? (
                        <div className="flex items-center gap-1 bg-[#FDF4F2] rounded-lg px-2 py-1 border border-[#E7B6AE]">
                          <span className="text-[11px] font-medium text-[#9B3B2E]">Delete?</span>
                          <button
                            type="button"
                            onClick={() => handleDelete(comment.id)}
                            aria-label="Confirm delete comment"
                            className="p-0.5 text-[#9B3B2E] hover:text-[#73261C]"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancel delete comment"
                            className="p-0.5 text-[#7D6A5A] hover:text-[#4F3D2F]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(comment.id)}
                          aria-label="Delete comment"
                          className="p-1.5 rounded-lg text-[#7D6A5A] hover:bg-[#FDF4F2] hover:text-[#9B3B2E] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-3">
                    <textarea
                      rows={3}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      maxLength={2000}
                      className="w-full rounded-xl border border-[#3B72CB] bg-[#FAF8F4] px-3 py-2 text-sm text-[#4F3D2F] focus:bg-white focus:outline-none"
                    />
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full px-3.5 py-1 text-xs font-medium text-[#7D6A5A] hover:bg-[#F4EFE6]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={editSaving}
                        onClick={() => handleSaveEdit(comment.id)}
                        className="rounded-full bg-[#3B72CB] px-4 py-1 text-xs font-semibold text-white hover:bg-[#2B59A6] disabled:opacity-60"
                      >
                        {editSaving ? 'Saving...' : 'Save changes'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed text-[#4F3D2F]/90 whitespace-pre-line">
                    {comment.body}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
