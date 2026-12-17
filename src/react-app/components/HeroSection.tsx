import { ArrowRight, Lightbulb, Lock, MessageSquare, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/react-app/theme';

const quickLinks = [
  { icon: Lock, label: 'Ruang Pribadi', href: '/ruang-pribadi' },
  { icon: MessageSquare, label: 'Diskusi', href: '/forum' },
  { icon: Sparkles, label: 'Beri Apresiasi', href: '/apresiasi' },
  { icon: Lightbulb, label: 'Kirim Ide', href: '/bank-ide' },
];

export default function HeroSection() {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  return (
    <section className={`manga-hero relative overflow-hidden px-4 pb-10 pt-4 sm:px-6 lg:px-8 ${isDarkMode ? 'manga-hero-dark text-white' : 'text-gray-800'}`}>
      <div className="relative mx-auto max-w-7xl text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
          <Sparkles className="h-4 w-4" />
          Komunitas OSIS SMPN 7
        </div>

        <div className="mb-5 flex flex-col items-center gap-3">
          <img
            src="/icon.png"
            alt="Logo OSIS Spentuba"
            className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-lg shadow-indigo-500/20 sm:h-28 sm:w-28"
          />
          <h1 className="text-center text-4xl font-black leading-tight sm:text-5xl">
            <span className="block bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              SMPN 7 Bangkalan
            </span>
            <span className={`${isDarkMode ? 'text-white' : 'text-gray-900'} mt-1 block`}>
              OSIS SPENTUBA
            </span>
          </h1>
        </div>

        <p className={`mx-auto mb-8 max-w-2xl text-sm leading-relaxed sm:text-base ${isDarkMode ? 'text-gray-200' : 'text-gray-600'}`}>
          Platform resmi OSIS SMPN 7 Bangkalan di Bangkalan, Jawa Timur, untuk apresiasi, kolaborasi, dan aksi nyata.
        </p>

        <div className="mx-auto mb-10 flex w-full max-w-2xl flex-col justify-center gap-2 sm:flex-row">
          <Link
            to="/album-kegiatan"
            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:shadow-xl sm:w-auto sm:text-base"
          >
            <Sparkles className="h-5 w-5 transition-transform group-hover:rotate-12" />
            Lihat Album Kegiatan
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link
            to="/struktur-organisasi"
            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all sm:w-auto sm:text-base ${isDarkMode ? 'border-gray-600 bg-white/10 text-gray-100 hover:bg-white/20' : 'border-gray-200 bg-white/80 text-gray-700 hover:bg-white'}`}
          >
            <Users className="h-5 w-5" />
            Kenali Pengurus OSIS
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 text-left sm:grid-cols-2">
          {quickLinks.map(({ icon: Icon, label, href }) => (
            <Link
              key={label}
              to={href}
              className="group flex min-h-20 items-center gap-3 rounded-2xl border border-white/70 bg-white/80 p-4 text-slate-800 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-700/70 dark:bg-slate-800/80 dark:text-slate-100"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md">
                <Icon className="h-5 w-5" />
              </span>
              <span className="font-semibold">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
