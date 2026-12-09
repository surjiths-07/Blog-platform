import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, PenSquare, User as UserIcon, LogOut, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar({ insideHero = false }: { insideHero?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setAccountMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    setAccountMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1 rounded-full text-[13px] font-medium transition-colors ${
      isActive
        ? 'text-[#3B72CB] font-semibold bg-[#EEF4FB]'
        : 'text-[#6D5A4B] hover:text-[#3E2F23]'
    }`;

  return (
    <header
      className={
        insideHero
          ? 'relative z-30 flex justify-center pt-5 px-4'
          : 'sticky top-0 z-30 flex justify-center pt-4 pb-2 px-4 pointer-events-none'
      }
    >
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto flex items-center justify-between gap-2 sm:gap-3 rounded-full bg-[#FAF8F4]/95 px-4 sm:px-6 py-2 shadow-[0_4px_20px_rgba(79,61,47,0.08)] border border-[#E6DFD3]/90 backdrop-blur-md max-w-full"
      >
        {/* Mobile brand mini-link */}
        <Link
          to="/"
          className="lg:hidden font-display text-sm text-[#3B72CB] tracking-tight pr-2 whitespace-nowrap"
        >
          Roam Report
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/articles" className={navLinkClass}>
            Articles
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
        </div>

        <div className="hidden md:block h-4 w-px bg-[#E6DFD3]" aria-hidden="true" />

        {/* Desktop Auth / Write actions */}
        <div className="hidden md:flex items-center gap-2" ref={menuRef}>
          {user ? (
            <>
              <Link
                to="/posts/new"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3B72CB] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#2B59A6] transition-colors"
              >
                <PenSquare className="w-3.5 h-3.5" aria-hidden="true" />
                Write
              </Link>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E6DFD3] bg-white pl-1.5 pr-3 py-1 text-[12px] font-medium text-[#4F3D2F] hover:border-[#C7BEB0] transition-colors"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.displayName}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-[#C6DDF5] text-[#2B59A6] flex items-center justify-center text-[10px] font-bold">
                      {user.displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[96px] truncate">{user.displayName.split(' ')[0]}</span>
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-[#E6DFD3] shadow-lg py-1.5 text-left z-40"
                  >
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#4F3D2F] hover:bg-[#FAF8F4]"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-[#7D6A5A]" />
                      Profile & Stories
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#9B3B2E] hover:bg-[#FDF4F2] text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-1 rounded-full text-[13px] font-medium text-[#6D5A4B] hover:text-[#3E2F23]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[#4F3D2F] px-3.5 py-1.5 text-[12px] font-semibold text-[#FAF8F4] hover:bg-[#3A2C21] transition-colors"
              >
                Join
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          className="md:hidden inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-[#4F3D2F] hover:bg-[#EFEAE0]"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((o) => !o)}
        >
          {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          <span>{mobileOpen ? 'Close' : 'Menu'}</span>
        </button>
      </nav>

      {/* Accessible Mobile Navigation Panel */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-label="Mobile navigation"
          className="pointer-events-auto md:hidden fixed inset-x-4 top-20 z-50 rounded-3xl bg-[#FAF8F4] border border-[#E6DFD3] shadow-2xl p-5 animate-fade-up"
        >
          <div className="flex flex-col gap-1.5">
            {[
              { to: '/', label: 'Home' },
              { to: '/articles', label: 'Articles' },
              { to: '/about', label: 'About' },
              { to: '/contact', label: 'Contact' },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-2.5 rounded-2xl text-sm font-medium ${
                    isActive
                      ? 'bg-[#C6DDF5]/60 text-[#2B59A6] font-semibold'
                      : 'text-[#4F3D2F] hover:bg-[#EFEAE0]/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="my-4 border-t border-[#E6DFD3]" />

          {user ? (
            <div className="flex flex-col gap-2">
              <Link
                to="/posts/new"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#3B72CB] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <PenSquare className="w-4 h-4" />
                Write a Story
              </Link>
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-sm font-medium text-[#4F3D2F]"
              >
                <UserIcon className="w-4 h-4" />
                {user.displayName} (Profile)
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium text-[#9B3B2E] hover:bg-[#FDF4F2]"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="text-center rounded-2xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-sm font-medium text-[#4F3D2F]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="text-center rounded-2xl bg-[#4F3D2F] px-4 py-2.5 text-sm font-semibold text-[#FAF8F4]"
              >
                Join
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
