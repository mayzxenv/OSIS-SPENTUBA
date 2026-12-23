export type ShareContentType = 'album' | 'announcement';

export function createShareUrl(type: ShareContentType, id: string | number): string {
  const url = new URL(`/share/${type}/${encodeURIComponent(String(id))}`, window.location.origin);
  url.searchParams.set('preview', String(Date.now()));
  return url.toString();
}
