import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { apiUrl } from '@/react-app/lib/api';

type Announcement = {
  id: number;
  title: string;
  summary: string;
  content: string;
  published_at: string;
};

type AnnouncementForm = {
  title: string;
  summary: string;
  content: string;
};

const emptyForm: AnnouncementForm = { title: '', summary: '', content: '' };

export default function AdminAnnouncements({ adminCode }: { adminCode: string }) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [form, setForm] = useState<AnnouncementForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const encodedAdminCode = encodeURIComponent(adminCode.trim());

  const loadAnnouncements = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(apiUrl('/api/announcements'));
      if (!response.ok) {
        throw new Error(`Announcement list failed: ${response.status}`);
      }

      const data: unknown = await response.json();
      setAnnouncements(Array.isArray(data) ? data as Announcement[] : []);
    } catch (error) {
      console.error('Error loading announcements:', error);
      setMessage('Gagal memuat informasi. Coba muat ulang halaman.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setIsSaving(true);

    const endpoint = editingId === null
      ? `/api/announcements?admin_code=${encodedAdminCode}`
      : `/api/announcements/${editingId}?admin_code=${encodedAdminCode}`;

    try {
      const response = await fetch(apiUrl(endpoint), {
        method: editingId === null ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || `Simpan informasi gagal: ${response.status}`);
      }

      resetForm();
      setMessage(editingId === null ? 'Informasi berhasil diterbitkan.' : 'Informasi berhasil diperbarui.');
      await loadAnnouncements();
    } catch (error) {
      console.error('Error saving announcement:', error);
      setMessage(error instanceof Error ? error.message : 'Gagal menyimpan informasi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (announcement: Announcement) => {
    setEditingId(announcement.id);
    setForm({
      title: announcement.title,
      summary: announcement.summary,
      content: announcement.content,
    });
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (announcement: Announcement) => {
    if (!window.confirm(`Hapus informasi "${announcement.title}"?`)) {
      return;
    }

    try {
      const response = await fetch(
        apiUrl(`/api/announcements/${announcement.id}?admin_code=${encodedAdminCode}`),
        { method: 'DELETE' },
      );
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || `Hapus informasi gagal: ${response.status}`);
      }

      setAnnouncements((current) => current.filter((item) => item.id !== announcement.id));
      if (editingId === announcement.id) {
        resetForm();
      }
      setMessage('Informasi berhasil dihapus.');
    } catch (error) {
      console.error('Error deleting announcement:', error);
      setMessage(error instanceof Error ? error.message : 'Gagal menghapus informasi.');
    }
  };

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <form onSubmit={handleSubmit} className="h-fit space-y-4 rounded-xl bg-white p-6 shadow-lg">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {editingId === null ? 'Terbitkan Informasi' : 'Edit Informasi'}
          </h2>
          <p className="mt-1 text-sm text-gray-600">Informasi yang disimpan langsung tampil publik dan masuk sitemap SEO.</p>
        </div>

        <label className="block text-sm font-medium text-gray-700">
          Judul
          <input
            required
            maxLength={160}
            value={form.title}
            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Ringkasan
          <textarea
            maxLength={300}
            rows={3}
            value={form.summary}
            onChange={(event) => setForm((current) => ({ ...current, summary: event.target.value }))}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            placeholder="Boleh dikosongkan; ringkasan akan dibuat dari isi informasi."
          />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Isi informasi
          <textarea
            required
            maxLength={10000}
            rows={8}
            value={form.content}
            onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        {message && <p role="status" className="text-sm text-amber-700">{message}</p>}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {editingId === null ? <Plus className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
            {isSaving ? 'Menyimpan...' : editingId === null ? 'Terbitkan' : 'Simpan Perubahan'}
          </button>
          {editingId !== null && (
            <button type="button" onClick={resetForm} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2">
              <X className="h-4 w-4" />
              Batal
            </button>
          )}
        </div>
      </form>

      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">Informasi Terbit ({announcements.length})</h2>
        {isLoading ? (
          <p className="text-gray-600">Memuat informasi...</p>
        ) : announcements.length === 0 ? (
          <p className="rounded-xl bg-white p-6 text-gray-600 shadow-lg">Belum ada informasi yang diterbitkan.</p>
        ) : announcements.map((announcement) => (
          <article key={announcement.id} className="rounded-xl bg-white p-5 shadow-lg">
            <p className="text-xs text-gray-500">
              {announcement.published_at ? new Date(announcement.published_at).toLocaleDateString('id-ID') : ''}
            </p>
            <h3 className="mt-1 text-lg font-bold text-gray-900">{announcement.title}</h3>
            <p className="mt-2 line-clamp-3 text-sm text-gray-600">{announcement.summary}</p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => handleEdit(announcement)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm">
                <Edit2 className="h-4 w-4" />
                Edit
              </button>
              <button type="button" onClick={() => void handleDelete(announcement)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700">
                <Trash2 className="h-4 w-4" />
                Hapus
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
