import {
  Camera,
  ChevronDown,
  ChevronUp,
  House,
  Heart,
  MessageSquare,
  Moon,
  Newspaper,
  Shield,
  Sparkles,
  Sun,
  Users2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTheme } from '@/react-app/theme';

const navItems = [
  { icon: Sparkles, label: 'Apresiasi', mobileLabel: 'Apresiasi', href: '/apresiasi' },
  { icon: Camera, label: 'Album Kegiatan', mobileLabel: 'Album', href: '/album-kegiatan' },
  { icon: Newspaper, label: 'Informasi', mobileLabel: 'Info', href: '/informasi' },
  { icon: Users2, label: 'Struktur Organisasi', mobileLabel: 'Struktur', href: '/struktur-organisasi' },
  { icon: MessageSquare, label: 'Forum', mobileLabel: 'Forum', href: '/forum' },
  { icon: Heart, label: 'Ruang Pribadi', mobileLabel: 'Pribadi', href: '/ruang-pribadi' },
];

const mobileNavItems = [
  { icon: House, label: 'Beranda', mobileLabel: 'Beranda', href: '/' },
  ...navItems.filter((item) => item.href !== '/struktur-organisasi'),
];

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24);
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  const navClassName = `site-navbar fixed left-1/2 top-3 z-50 hidden w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-3 py-2 shadow-lg shadow-slate-900/10 backdrop-blur-xl transition-all duration-300 dark:border-slate-700/80 dark:bg-slate-900/90 lg:flex${isScrolled ? ' is-scrolled' : ''}${isExpanded ? ' is-expanded' : ''}`;

  return (
    <>
      <nav className={navClassName} aria-label="Main navigation">
        <Link to="/" className="site-brand flex shrink-0 items-center gap-2 rounded-full px-1.5 py-1">
          <img
            src="/icon.png"
            alt="Logo OSIS SMPN 7 Bangkalan"
            className="site-brand-icon h-9 w-9 rounded-full object-cover"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = '/logo.svg';
            }}
          />
          <span className="site-brand-copy leading-tight">
            <span className="block whitespace-nowrap font-['Space_Grotesk'] text-sm font-bold text-slate-900 dark:text-slate-100">
              OSIS SPENTUBA
            </span>
            <span className="desktop-brand-caption block whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Website Resmi OSIS
            </span>
          </span>
        </Link>

        <div className="site-desktop-links flex min-w-0 items-center justify-center gap-0.5">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) =>
                `site-nav-link group flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-2 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white${isActive ? ' is-active' : ''}`
              }
            >
              <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap text-xs font-semibold">{item.label}</span>
            </NavLink>
          ))}
        </div>

        <div className="site-desktop-actions flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="site-action-button inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
            aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span className="desktop-action-label">{theme === 'dark' ? 'Terang' : 'Gelap'}</span>
          </button>
          <Link
            to="/admin"
            className="site-action-button inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-700 dark:text-slate-100 dark:hover:bg-slate-800 dark:hover:text-amber-300"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span className="desktop-action-label">Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsExpanded((expanded) => !expanded)}
            className="site-expand-button ml-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label={isExpanded ? 'Kecilkan navigasi' : 'Perbesar navigasi'}
            aria-expanded={isExpanded}
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      <nav className="mobile-tab-bar fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 flex items-stretch justify-around rounded-full border border-slate-200/80 bg-white/95 px-1.5 py-1.5 shadow-xl shadow-slate-900/15 backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95 lg:hidden" aria-label="Main navigation">
        {mobileNavItems.map((item) => (
          <NavLink
            key={item.href}
            to={item.href}
            aria-label={item.label}
            className={({ isActive }) =>
              `mobile-tab-link flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-slate-500 transition-colors dark:text-slate-400${isActive ? ' is-active' : ''}`
            }
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate text-[10px] font-semibold leading-none">{item.mobileLabel}</span>
          </NavLink>
        ))}
      </nav>

      <div className="hidden h-20 shrink-0 lg:block" aria-hidden="true" />
    </>
  );
}
