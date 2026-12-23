import { useEffect, useState } from 'react';
import { apiUrl } from '@/react-app/lib/api';
import { createShareUrl } from '@/react-app/lib/share';
import Navbar from '../components/Navbar';

type Announcement = {
  id: number;
  title: string;
  summary: string;
  content: string;
  published_at: string;
};

export default function Informasi() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const loadAnnouncements = async () => {
      try {
        const response = await fetch(apiUrl('/api/announcements'));
        if (!response.ok) {
          throw new Error(`Announcement list failed: ${response.status}`);
        }

        const data: unknown = await response.json();
        setAnnouncements(Array.isArray(data) ? data as Announcement[] : []);
      } catch (error) {
        console.error('Error loading announcements:', error);
        setErrorMessage('Informasi belum dapat dimuat. Coba lagi nanti.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadAnnouncements();
  }, []);

  useEffect(() => {
    if (isLoading || !window.location.hash) {
      return;
    }

    const targetId = decodeURIComponent(window.location.hash.slice(1));
    requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [announcements, isLoading]);

  return (
    <div className="min-h-screen bg-slate-50 pt-20 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <header className="mb-10">
          <p className="font-semibold uppercase tracking-widest text-indigo-600">OSIS Spentuba</p>
          <h1 className="mt-2 text-4xl font-black">Informasi</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">Berita dan informasi terbaru dari OSIS.</p>
        </header>

        {isLoading ? (
          <p role="status">Memuat informasi...</p>
        ) : errorMessage ? (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{errorMessage}</p>
        ) : announcements.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 shadow dark:bg-slate-900">Belum ada informasi terbaru.</p>
        ) : (
          <div className="space-y-6">
            {announcements.map((announcement) => (
              <article
                key={announcement.id}
                id={`info-${announcement.id}`}
                className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <time dateTime={announcement.published_at} className="text-sm text-slate-500">
                  {new Date(announcement.published_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </time>
                <h2 className="mt-2 text-2xl font-bold">{announcement.title}</h2>
                <p className="mt-3 font-medium text-slate-700 dark:text-slate-200">{announcement.summary}</p>
                <p className="mt-4 whitespace-pre-wrap leading-relaxed text-slate-600 dark:text-slate-300">{announcement.content}</p>
                <a
                  href={createShareUrl('announcement', announcement.id)}
                  className="mt-5 inline-flex font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Bagikan informasi
                </a>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
