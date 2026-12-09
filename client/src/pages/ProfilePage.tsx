import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  MapPin,
  PenSquare,
  Pencil,
  Trash2,
  Upload,
  Check,
  X,
  Eye,
  Send,
  FileText,
} from 'lucide-react';
import { apiRequest, ApiError, uploadImage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EditorialLayout } from '../components/EditorialLayout';
import { PostCard, formatEditorialDate } from '../components/PostCard';
import { PostCardSkeleton } from '../components/LoadingSkeleton';
import type { Post, User } from '../types';

export function ProfilePage() {
  const { identifier } = useParams<{ identifier?: string }>();
  const { user: currentUser, loading: authLoading, setUser } = useAuth();
  const isOwnDashboard = !identifier;

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'published' | 'draft'>('published');
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOwnDashboard) {
      if (authLoading) return;
      if (!currentUser) {
        setLoading(false);
        return;
      }

      let active = true;
      setLoading(true);
      setError(null);
      setProfileUser(currentUser);
      setDisplayName(currentUser.displayName);
      setAvatarUrl(currentUser.avatarUrl || '');
      setBio(currentUser.bio || '');
      setLocation(currentUser.location || '');

      apiRequest<{ posts: Post[] }>('/users/me/posts')
        .then((res) => {
          if (active) setPosts(res.posts);
        })
        .catch((err) => {
          if (active) {
            setError(err instanceof ApiError ? err.message : 'Unable to load your stories.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    } else if (identifier) {
      let active = true;
      setLoading(true);
      setError(null);

      apiRequest<{ user: User; posts: Post[] }>(`/users/${identifier}`)
        .then((res) => {
          if (active) {
            setProfileUser(res.user);
            setPosts(res.posts);
          }
        })
        .catch((err) => {
          if (active) {
            setError(err instanceof ApiError ? err.message : 'Author profile not found.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }
  }, [identifier, isOwnDashboard, currentUser, authLoading]);

  if (isOwnDashboard && !authLoading && !currentUser) {
    return <Navigate to="/login" state={{ from: '/profile' }} replace />;
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setProfileError(null);
    try {
      const res = await uploadImage(file);
      setAvatarUrl(res.url);
    } catch (err) {
      setProfileError(err instanceof ApiError ? err.message : 'Avatar upload failed.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: User }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName: displayName.trim(),
          avatarUrl: avatarUrl.trim(),
          bio: bio.trim(),
          location: location.trim(),
        }),
      });
      setUser(res.user);
      setProfileUser(res.user);
      setEditingProfile(false);
      setProfileSuccess('Profile updated.');
    } catch (err) {
      setProfileError(err instanceof ApiError ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTogglePublish = async (post: Post) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    setActionMsg(null);
    try {
      const res = await apiRequest<{ post: Post }>(`/posts/${post.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, ...res.post } : p)));
      setActionMsg(
        nextStatus === 'published'
          ? `"${post.title}" is now published.`
          : `"${post.title}" moved to drafts.`
      );
    } catch (err) {
      setActionMsg(err instanceof ApiError ? err.message : 'Could not update story status.');
    }
  };

  const handleDeletePost = async (postId: number) => {
    setActionMsg(null);
    try {
      await apiRequest(`/posts/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setConfirmDeleteId(null);
      setActionMsg('Story deleted.');
    } catch (err) {
      setActionMsg(err instanceof ApiError ? err.message : 'Could not delete story.');
    }
  };

  const canManage = Boolean(
    isOwnDashboard || (currentUser && profileUser && currentUser.id === profileUser.id)
  );
  const publishedPosts = posts.filter((p) => p.status === 'published');
  const draftPosts = posts.filter((p) => p.status === 'draft');
  const displayedPosts = canManage
    ? activeTab === 'published'
      ? publishedPosts
      : draftPosts
    : publishedPosts;

  return (
    <EditorialLayout
      sidebarLocation={profileUser?.location || 'Writer Profile'}
      sidebarCoordinates={profileUser ? `@${profileUser.username}` : 'Journal'}
      showScenicRidge={false}
    >
      <section className="mx-auto max-w-4xl px-6 sm:px-10 py-10">
        {loading ? (
          <div className="space-y-8">
            <div className="animate-pulse rounded-3xl bg-white border border-[#E6DFD3] p-8 flex items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-[#E8E2D7]" />
              <div className="flex-1 space-y-2.5">
                <div className="h-6 w-48 rounded bg-[#E8E2D7]" />
                <div className="h-4 w-72 rounded bg-[#E8E2D7]" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <PostCardSkeleton />
              <PostCardSkeleton />
            </div>
          </div>
        ) : error || !profileUser ? (
          <div className="rounded-3xl bg-white border border-[#E6DFD3] p-10 text-center">
            <h1 className="font-serif-editorial text-2xl text-[#4F3D2F]">
              {error || 'Author not found'}
            </h1>
            <Link
              to="/articles"
              className="mt-5 inline-block rounded-full bg-[#3B72CB] px-5 py-2 text-xs font-semibold text-white"
            >
              Browse all stories
            </Link>
          </div>
        ) : (
          <>
            {/* Profile Header Card */}
            <div className="rounded-3xl bg-white border border-[#E6DFD3] p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                {profileUser.avatarUrl ? (
                  <img
                    src={profileUser.avatarUrl}
                    alt={profileUser.displayName}
                    className="w-24 h-24 rounded-full object-cover border-2 border-[#E6DFD3] shrink-0"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-[#C6DDF5] text-[#2B59A6] flex items-center justify-center text-3xl font-bold shrink-0">
                    {profileUser.displayName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="flex-1 text-center sm:text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#4F3D2F]">
                        {profileUser.displayName}
                      </h1>
                      <p className="text-xs font-medium text-[#8D7A6A]">
                        @{profileUser.username}
                        {profileUser.location && (
                          <span className="inline-flex items-center gap-1 ml-3">
                            <MapPin className="w-3 h-3" aria-hidden="true" />
                            {profileUser.location}
                          </span>
                        )}
                      </p>
                    </div>

                    {canManage && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProfile((v) => !v);
                            setProfileError(null);
                            setProfileSuccess(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] px-4 py-1.5 text-xs font-semibold text-[#4F3D2F] hover:border-[#3B72CB]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {editingProfile ? 'Cancel Edit' : 'Edit Profile'}
                        </button>
                        <Link
                          to="/posts/new"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#3B72CB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2B59A6]"
                        >
                          <PenSquare className="w-3.5 h-3.5" />
                          New Story
                        </Link>
                      </div>
                    )}
                  </div>

                  {profileUser.bio ? (
                    <p className="mt-3 text-sm leading-relaxed text-[#6D5A4B]">
                      {profileUser.bio}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs italic text-[#9C8A7A]">
                      No writer bio added yet.
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-[#8D7A6A]">
                    <span>
                      <strong className="text-[#4F3D2F]">{publishedPosts.length}</strong> published{' '}
                      {publishedPosts.length === 1 ? 'story' : 'stories'}
                    </span>
                    {canManage && (
                      <span>
                        <strong className="text-[#4F3D2F]">{draftPosts.length}</strong>{' '}
                        {draftPosts.length === 1 ? 'draft' : 'drafts'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {profileSuccess && (
                <p role="status" className="mt-4 text-xs font-medium text-[#2B59A6]">
                  {profileSuccess}
                </p>
              )}

              {/* Edit Profile Form */}
              {canManage && editingProfile && (
                <form
                  onSubmit={handleSaveProfile}
                  className="mt-6 pt-6 border-t border-[#E6DFD3] space-y-4 animate-fade-up"
                >
                  {profileError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#E7B6AE] bg-[#FDF4F2] px-4 py-2.5 text-xs font-medium text-[#9B3B2E]"
                    >
                      {profileError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="prof-name" className="block text-xs font-semibold text-[#5C4636]">
                        Display Name
                      </label>
                      <input
                        id="prof-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-loc" className="block text-xs font-semibold text-[#5C4636]">
                        Location
                      </label>
                      <input
                        id="prof-loc"
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Oaxaca, Mexico"
                        className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-avatar" className="block text-xs font-semibold text-[#5C4636]">
                      Avatar Image URL or Upload
                    </label>
                    <div className="mt-1.5 flex flex-col sm:flex-row gap-2">
                      <input
                        id="prof-avatar"
                        type="text"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="/images/avatar-clara.jpg or https://..."
                        className="flex-1 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-4 py-2 text-xs font-semibold text-[#4F3D2F] cursor-pointer hover:bg-[#EFEAE0]">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingAvatar ? 'Uploading...' : 'Upload Photo'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/avif"
                          onChange={handleAvatarUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-bio" className="block text-xs font-semibold text-[#5C4636]">
                      Bio
                    </label>
                    <textarea
                      id="prof-bio"
                      rows={3}
                      maxLength={400}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="A short note about what routes and places you write about..."
                      className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="rounded-full px-4 py-2 text-xs font-medium text-[#7D6A5A] hover:bg-[#F4EFE6]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="rounded-full bg-[#3B72CB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2B59A6] disabled:opacity-60"
                    >
                      {savingProfile ? 'Saving...' : 'Save Profile'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Author's Stories Section */}
            <div className="mt-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DFD3] pb-4">
                <h2 className="font-serif-editorial text-2xl font-semibold text-[#5C4636]">
                  {canManage ? 'Your Stories' : `Stories by ${profileUser.displayName}`}
                </h2>

                {canManage && (
                  <div className="flex items-center gap-2" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'published'}
                      onClick={() => setActiveTab('published')}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                        activeTab === 'published'
                          ? 'bg-[#3B72CB] text-white'
                          : 'bg-[#EFEAE0] text-[#6D5A4B] hover:bg-[#E4DDD0]'
                      }`}
                    >
                      Published ({publishedPosts.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'draft'}
                      onClick={() => setActiveTab('draft')}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                        activeTab === 'draft'
                          ? 'bg-[#3B72CB] text-white'
                          : 'bg-[#EFEAE0] text-[#6D5A4B] hover:bg-[#E4DDD0]'
                      }`}
                    >
                      Drafts ({draftPosts.length})
                    </button>
                  </div>
                )}
              </div>

              {actionMsg && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-[#C6DDF5] bg-[#EEF4FB] px-4 py-2.5 text-xs font-medium text-[#2B59A6]"
                >
                  {actionMsg}
                </div>
              )}

              {displayedPosts.length === 0 ? (
                <div className="mt-8 rounded-3xl border border-dashed border-[#D6CEC2] bg-white/70 py-14 px-6 text-center">
                  <FileText className="w-8 h-8 text-[#9C8A7A] mx-auto" aria-hidden="true" />
                  <p className="mt-3 font-serif-editorial text-xl text-[#5C4636]">
                    {canManage
                      ? activeTab === 'draft'
                        ? 'No saved drafts'
                        : 'You have not published any stories yet'
                      : 'No published stories yet'}
                  </p>
                  {canManage && (
                    <Link
                      to="/posts/new"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#3B72CB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2B59A6]"
                    >
                      <PenSquare className="w-3.5 h-3.5" />
                      Write your first story
                    </Link>
                  )}
                </div>
              ) : canManage ? (
                /* Author Management Rows */
                <div className="mt-6 space-y-4">
                  {displayedPosts.map((post) => (
                    <article
                      key={post.id}
                      className="rounded-2xl bg-white border border-[#E6DFD3] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-2xs"
                    >
                      <Link
                        to={`/articles/${post.slug}`}
                        className="w-full sm:w-32 aspect-[4/3] rounded-xl overflow-hidden bg-[#EFEAE0] shrink-0"
                      >
                        <img
                          src={post.coverImage}
                          alt={post.title}
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8D7A6A]">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${
                              post.status === 'published'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {post.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                          <span>{formatEditorialDate(post.publishedAt || post.createdAt)}</span>
                          {post.category && <span>· {post.category.name}</span>}
                          <span>· {post.commentCount} comments</span>
                        </div>

                        <h3 className="mt-1.5 font-serif-editorial text-lg font-semibold text-[#4F3D2F] truncate">
                          <Link to={`/articles/${post.slug}`} className="hover:text-[#3B72CB]">
                            {post.title}
                          </Link>
                        </h3>
                        <p className="mt-1 text-xs text-[#7D6A5A] line-clamp-1">{post.excerpt}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                          to={`/articles/${post.slug}`}
                          aria-label={`View ${post.title}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD3] px-3 py-1.5 text-xs font-medium text-[#5C4636] hover:bg-[#FAF8F4]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </Link>
                        <Link
                          to={`/posts/${post.id}/edit`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD3] px-3 py-1.5 text-xs font-medium text-[#5C4636] hover:border-[#3B72CB] hover:text-[#3B72CB]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(post)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#C6DDF5] bg-[#EEF4FB] px-3 py-1.5 text-xs font-semibold text-[#2B59A6] hover:bg-[#DCEAF9]"
                        >
                          <Send className="w-3 h-3" />
                          {post.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        {confirmDeleteId === post.id ? (
                          <div className="inline-flex items-center gap-1 rounded-full border border-[#E7B6AE] bg-[#FDF4F2] px-3 py-1.5 text-xs">
                            <span className="text-[#9B3B2E] font-medium">Confirm?</span>
                            <button
                              type="button"
                              onClick={() => handleDeletePost(post.id)}
                              aria-label="Confirm delete post"
                              className="text-[#9B3B2E] p-0.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              aria-label="Cancel delete post"
                              className="text-[#7D6A5A] p-0.5"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(post.id)}
                            aria-label={`Delete ${post.title}`}
                            className="p-1.5 rounded-full text-[#8D7A6A] hover:bg-[#FDF4F2] hover:text-[#9B3B2E]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10">
                  {displayedPosts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </EditorialLayout>
  );
}
