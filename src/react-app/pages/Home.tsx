import { useEffect, useState } from 'react';
import { ArrowRight, Camera, Gift, Lightbulb, Lock, Sparkles, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import HeroSection from '@/react-app/components/HeroSection';
import { apiUrl } from '@/react-app/lib/api';

type ResourceStatus = 'loading' | 'ready' | 'error';

interface AlbumPreview {
  id: string | number;
  title: string;
  date: string;
  photos: string[];
}

interface AppreciationLeader {
  to_name: string;
  count: number;
}

interface IdeaLeader {
  id: string | number;
  title: string;
  user_name: string;
  votes: number;
}

interface ApiRecord {
  [key: string]: unknown;
}

function isApiRecord(value: unknown): value is ApiRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function readId(value: unknown, fallback: string): string | number {
  return typeof value === 'number' || typeof value === 'string' ? value : fallback;
}

function readCount(value: unknown): number {
  const count = Number(value);
  return Number.isFinite(count) ? count : 0;
}

function normalizeAlbum(value: unknown): AlbumPreview {
  if (!isApiRecord(value)) {
    throw new Error('Invalid album received from API');
  }

  const photos = Array.isArray(value.photos)
    ? value.photos.filter((photo): photo is string => typeof photo === 'string' && photo.trim().length > 0)
    : [];
  const fallbackPhoto = typeof value.photo === 'string' && value.photo.trim() ? [value.photo] : [];

  return {
    id: readId(value.id, readText(value.title, 'album')),
    title: readText(value.title, 'Kegiatan OSIS'),
    date: readText(value.date, ''),
    photos: photos.length > 0 ? photos : fallbackPhoto,
  };
}

function normalizeAppreciationLeader(value: unknown): AppreciationLeader {
  if (!isApiRecord(value)) {
    throw new Error('Invalid appreciation leaderboard entry received from API');
  }

  return {
    to_name: readText(value.to_name, 'Siswa'),
    count: readCount(value.count),
  };
}

function normalizeIdeaLeader(value: unknown): IdeaLeader {
  if (!isApiRecord(value)) {
    throw new Error('Invalid idea leaderboard entry received from API');
  }

  return {
    id: readId(value.id, readText(value.title, 'idea')),
    title: readText(value.title, 'Ide siswa'),
    user_name: readText(value.user_name, 'Anonim'),
    votes: readCount(value.votes),
  };
}

async function fetchList<T>(path: string, normalize: (value: unknown) => T): Promise<T[]> {
  const response = await fetch(apiUrl(path), {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Request failed for ${path}: ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error(`Invalid list response from ${path}`);
  }

  return payload.map(normalize);
}

function formatAlbumDate(date: string): string {
  if (!date) {
    return '';
  }

  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? date : parsedDate.toLocaleDateString('id-ID');
}

export default function Home() {
  const [albums, setAlbums] = useState<AlbumPreview[]>([]);
  const [albumStatus, setAlbumStatus] = useState<ResourceStatus>('loading');
  const [appreciationLeaders, setAppreciationLeaders] = useState<AppreciationLeader[]>([]);
  const [appreciationStatus, setAppreciationStatus] = useState<ResourceStatus>('loading');
  const [ideaLeaders, setIdeaLeaders] = useState<IdeaLeader[]>([]);
  const [ideaStatus, setIdeaStatus] = useState<ResourceStatus>('loading');

  useEffect(() => {
    let active = true;

    const loadAlbums = async () => {
      try {
        const latestAlbums = await fetchList('/api/albums', normalizeAlbum);
        if (active) {
          setAlbums(latestAlbums.slice(0, 3));
          setAlbumStatus('ready');
        }
      } catch (error) {
        console.error('Error loading latest albums:', error);
        if (active) {
          setAlbumStatus('error');
        }
      }
    };

    const loadAppreciationLeaderboard = async () => {
      try {
        const leaders = await fetchList('/api/appreciations/leaderboard', normalizeAppreciationLeader);
        if (active) {
          setAppreciationLeaders(leaders.slice(0, 5));
          setAppreciationStatus('ready');
        }
      } catch (error) {
        console.error('Error loading appreciation leaderboard:', error);
        if (active) {
          setAppreciationStatus('error');
        }
      }
    };

    const loadIdeaLeaderboard = async () => {
      try {
        const leaders = await fetchList('/api/ideas', normalizeIdeaLeader);
        if (active) {
          setIdeaLeaders(leaders.slice(0, 5));
          setIdeaStatus('ready');
        }
      } catch (error) {
        console.error('Error loading idea leaderboard:', error);
        if (active) {
          setIdeaStatus('error');
        }
      }
    };

    void loadAlbums();
    void loadAppreciationLeaderboard();
    void loadIdeaLeaderboard();

    return () => {
      active = false;
    };
  }, []);

  const mainMenu = [
    { icon: Lock, label: 'Ruang Pribadi', href: '/ruang-pribadi' },
    { icon: Camera, label: 'Album', href: '/album-kegiatan' },
    { icon: Lightbulb, label: 'Ide', href: '/bank-ide' },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />
      <HeroSection />

      <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6" aria-labelledby="latest-albums-heading">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="latest-albums-heading" className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-slate-100">
              <Camera className="h-5 w-5 text-sky-600" />
              Album terbaru
            </h2>
            {albums.length > 0 && (
              <Link to="/album-kegiatan" className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:underline dark:text-sky-400">
                Lihat semua <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          {albumStatus === 'loading' ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Memuat album terbaru...</p>
          ) : albumStatus === 'error' ? (
            <p role="status" className="text-sm text-rose-700 dark:text-rose-300">Album terbaru tidak dapat dimuat. Coba buka halaman album.</p>
          ) : albums.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Belum ada album yang diposting.</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {albums.map((album) => (
                <Link
                  key={album.id}
                  to={`/album-kegiatan#album-${album.id}`}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 transition-transform hover:-translate-y-1 dark:border-slate-700 dark:bg-slate-800"
                >
                  {album.photos[0] ? (
                    <img src={album.photos[0]} alt="" className="h-40 w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-gradient-to-br from-indigo-600 to-purple-600 text-white">
                      <Camera className="h-10 w-10" aria-hidden="true" />
                    </div>
                  )}
                  <div className="p-4">
                    <h3 className="font-bold text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">{album.title}</h3>
                    {album.date && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{formatAlbumDate(album.date)}</p>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8" aria-labelledby="main-menu-heading">
          <h2 id="main-menu-heading" className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-sky-700 dark:text-sky-400">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Menu utama
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mainMenu.map(({ icon: Icon, label, href }) => (
              <Link
                key={label}
                to={href}
                className="group flex min-h-20 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{label}</span>
                <ArrowRight className="ml-auto h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2" aria-label="Papan peringkat siswa">
          <LeaderboardPanel
            icon={<Trophy className="h-5 w-5 text-amber-500" />}
            title="Leaderboard Apresiasi"
            status={appreciationStatus}
            hasEntries={appreciationLeaders.length > 0}
            loadingMessage="Memuat leaderboard..."
            errorMessage="Leaderboard apresiasi tidak dapat dimuat."
            emptyMessage="Belum ada data leaderboard."
          >
            <ol className="space-y-3">
              {appreciationLeaders.map((leader, index) => (
                <li key={`${leader.to_name}-${index}`} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="font-bold text-indigo-600 dark:text-indigo-300">#{index + 1}</span>
                    <span className="truncate font-medium text-slate-800 dark:text-slate-100">{leader.to_name}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-slate-600 dark:text-slate-300">{leader.count} apresiasi</span>
                </li>
              ))}
            </ol>
          </LeaderboardPanel>

          <LeaderboardPanel
            icon={<Gift className="h-5 w-5 text-violet-500" />}
            title="Leaderboard Ide"
            status={ideaStatus}
            hasEntries={ideaLeaders.length > 0}
            loadingMessage="Memuat leaderboard..."
            errorMessage="Leaderboard ide tidak dapat dimuat."
            emptyMessage="Belum ada ide yang masuk."
          >
            <ol className="space-y-3">
              {ideaLeaders.map((leader, index) => (
                <li key={leader.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="font-bold text-indigo-600 dark:text-indigo-300">#{index + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-800 dark:text-slate-100">{leader.title}</span>
                      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{leader.user_name}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-slate-600 dark:text-slate-300">{leader.votes} suara</span>
                </li>
              ))}
            </ol>
          </LeaderboardPanel>
        </section>
      </main>
    </div>
  );
}

interface LeaderboardPanelProps {
  icon: React.ReactNode;
  title: string;
  status: ResourceStatus;
  hasEntries: boolean;
  loadingMessage: string;
  errorMessage: string;
  emptyMessage: string;
  children: React.ReactNode;
}

function LeaderboardPanel({
  icon,
  title,
  status,
  hasEntries,
  loadingMessage,
  errorMessage,
  emptyMessage,
  children,
}: LeaderboardPanelProps) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6" aria-label={title}>
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
        {icon}
        {title}
      </h2>
      {status === 'loading' ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{loadingMessage}</p>
      ) : status === 'error' ? (
        <p role="status" className="text-sm text-rose-700 dark:text-rose-300">{errorMessage}</p>
      ) : hasEntries ? (
        children
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">{emptyMessage}</p>
      )}
    </section>
  );
}
