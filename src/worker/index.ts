import { Hono } from "hono";
import { setCookie } from "hono/cookie";
import { cors } from "hono/cors";

interface Env {
  DB: any;
  ADMIN_ACCESS_CODE?: string;
}

const DEFAULT_ADMIN_CODE = "OSIS2024";
const PUBLIC_SITE_URL = "https://sispentuba.web.id";

function parseStoredList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  }

  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
      }
    } catch {
      return [value].filter((item) => item.trim().length > 0);
    }
  }

  return [];
}

function mapAlbumRow(row: any) {
  return {
    ...row,
    photos: parseStoredList(row?.photos_json ?? row?.photos),
    videos: parseStoredList(row?.videos_json ?? row?.videos),
    visibility_days: row?.visibility_days === null || row?.visibility_days === undefined ? null : Number(row.visibility_days),
    expires_at: row?.expires_at || null,
    likes: Number(row?.likes || 0),
    comments_count: Number(row?.comments_count || 0),
    shares: Number(row?.shares || 0),
  };
}

function parseVisibilityDays(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  if (parsed === 1 || parsed === 7 || parsed === 30) {
    return parsed;
  }

  return null;
}

function computeExpiresAtIso(visibilityDays: number | null): string | null {
  if (!visibilityDays) {
    return null;
  }

  const expiresAt = new Date();
  expiresAt.setUTCDate(expiresAt.getUTCDate() + visibilityDays);
  return expiresAt.toISOString();
}

function normalizeReportCategory(value: unknown): string {
  const allowed = new Set(["teman_curhat", "laporan_pelanggaran", "laporan_bullying"]);
  const normalized = typeof value === "string" ? value.trim() : "";
  return allowed.has(normalized) ? normalized : "laporan_bullying";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function compactDescription(value: unknown): string {
  return typeof value === "string"
    ? value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 280)
    : "";
}

function parseDataUrlImage(value: string): { contentType: string; bytes: Uint8Array } | null {
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(value);
  if (!match) {
    return null;
  }

  try {
    const binary = atob(match[2]);
    return {
      contentType: match[1].toLowerCase(),
      bytes: Uint8Array.from(binary, (character) => character.charCodeAt(0)),
    };
  } catch {
    return null;
  }
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sitemapLastmod(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) {
    return "";
  }

  const timestamp = new Date(value);
  return Number.isNaN(timestamp.getTime()) ? "" : timestamp.toISOString();
}

const app = new Hono<{ Bindings: Env }>();

app.use(
  "/api/*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "X-Admin-Code"],
  })
);

// OAuth compatibility endpoints
app.get("/api/oauth/google/redirect_url", async (c) => {
  return c.json({ redirectUrl: "#" }, 200);
});

app.post("/api/sessions", async (c) => {
  const body = await c.req.json();

  if (!body.code) {
    return c.json({ error: "No authorization code provided" }, 400);
  }

  // Temporary session token while full OAuth is being wired.
  const sessionToken = "session-token";

  setCookie(c, "SESSION_TOKEN", sessionToken, {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: true,
    maxAge: 60 * 24 * 60 * 60, // 60 days
  });

  return c.json({ success: true }, 200);
});

app.get("/api/users/me", async (c) => {
  // Temporary profile payload for compatibility with current frontend login flow.
  return c.json({
    id: "user",
    email: "user@example.com",
    name: "Pengguna OSIS"
  });
});

app.get("/api/logout", async (c) => {
  setCookie(c, "SESSION_TOKEN", "", {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: true,
    maxAge: 0,
  });

  return c.json({ success: true }, 200);
});

// Admin code verification endpoint
app.post("/api/admin/verify-code", async (c) => {
  const body = await c.req.json<{ code: string }>();
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const userCode = (body.code || "").trim();

  if (userCode === adminCode) {
    return c.json({ success: true }, 200);
  }
  return c.json({ error: "Invalid admin code" }, 401);
});

app.get("/api/announcements", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, title, summary, content, published_at, created_at, updated_at FROM announcements ORDER BY published_at DESC"
  ).all();

  return c.json(results);
});

app.get("/api/announcements/:id", async (c) => {
  const id = c.req.param("id");
  const announcement = await c.env.DB.prepare(
    "SELECT id, title, summary, content, published_at, created_at, updated_at FROM announcements WHERE id = ?"
  ).bind(id).first();

  if (!announcement) {
    return c.json({ error: "Announcement not found" }, 404);
  }

  return c.json(announcement);
});

app.post("/api/announcements", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();

  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const body = await c.req.json<{ title?: string; summary?: string; content?: string }>();
  const title = body.title?.trim() || "";
  const content = body.content?.trim() || "";
  const summary = body.summary?.trim() || compactDescription(content);

  if (!title || !content || title.length > 160 || summary.length > 300 || content.length > 10000) {
    return c.json({ error: "Title, summary, or content is invalid" }, 400);
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO announcements (title, summary, content)
     VALUES (?, ?, ?)`
  ).bind(title, summary, content).run();

  const announcement = await c.env.DB.prepare(
    "SELECT id, title, summary, content, published_at, created_at, updated_at FROM announcements WHERE id = ?"
  ).bind(result.meta.last_row_id).first();

  return c.json({ success: true, announcement }, 201);
});

app.patch("/api/announcements/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();

  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const id = c.req.param("id");
  const body = await c.req.json<{ title?: string; summary?: string; content?: string }>();
  const title = body.title?.trim() || "";
  const content = body.content?.trim() || "";
  const summary = body.summary?.trim() || compactDescription(content);

  if (!title || !content || title.length > 160 || summary.length > 300 || content.length > 10000) {
    return c.json({ error: "Title, summary, or content is invalid" }, 400);
  }

  const result = await c.env.DB.prepare(
    `UPDATE announcements
     SET title = ?, summary = ?, content = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).bind(title, summary, content, id).run();

  if (!result.meta.changes) {
    return c.json({ error: "Announcement not found" }, 404);
  }

  const announcement = await c.env.DB.prepare(
    "SELECT id, title, summary, content, published_at, created_at, updated_at FROM announcements WHERE id = ?"
  ).bind(id).first();

  return c.json({ success: true, announcement });
});

app.delete("/api/announcements/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();

  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const result = await c.env.DB.prepare("DELETE FROM announcements WHERE id = ?").bind(c.req.param("id")).run();
  if (!result.meta.changes) {
    return c.json({ error: "Announcement not found" }, 404);
  }

  return c.json({ success: true });
});

app.get("/api/albums/:id/photos/:index", async (c) => {
  const id = c.req.param("id");
  const index = Number(c.req.param("index"));
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(index) || index < 0) {
    return c.notFound();
  }

  const album = await c.env.DB.prepare(
    `SELECT photos_json, expires_at FROM albums
     WHERE id = ? AND (expires_at IS NULL OR datetime(expires_at) > datetime('now'))`
  ).bind(id).first();

  if (!album) {
    return c.notFound();
  }

  const photo = parseStoredList(album.photos_json)[index];
  if (!photo) {
    return c.notFound();
  }

  if (/^https?:\/\//i.test(photo)) {
    return c.redirect(photo, 302);
  }

  const image = parseDataUrlImage(photo);
  if (!image) {
    return c.notFound();
  }

  return new Response(image.bytes, {
    headers: {
      "Cache-Control": "public, max-age=300",
      "Content-Type": image.contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
});

app.get("/api/share/:type/:id", async (c) => {
  const type = c.req.param("type");
  const id = c.req.param("id");
  if (!/^\d+$/.test(id)) {
    return c.notFound();
  }

  let title = "";
  let description = "";
  let content = "";
  let imageUrl = `${PUBLIC_SITE_URL}/Dark%20Blue%20Black%20Circle%20Modern%20Class%20Logo%20-%201.png`;
  let hasImage = false;
  let targetPath = "/";

  if (type === "album") {
    const album = await c.env.DB.prepare(
      `SELECT title, date, location, description, photos_json, expires_at FROM albums
       WHERE id = ? AND (expires_at IS NULL OR datetime(expires_at) > datetime('now'))`
    ).bind(id).first();
    if (!album) return c.notFound();

    title = album.title || "Album kegiatan OSIS";
    content = album.description || "";
    description = compactDescription(`${album.description || ""} ${album.date || ""} ${album.location || ""}`);
    if (parseStoredList(album.photos_json).length > 0) {
      imageUrl = `${PUBLIC_SITE_URL}/api/albums/${id}/photos/0`;
      hasImage = true;
    }
    targetPath = `/album-kegiatan#album-${id}`;
  } else if (type === "announcement") {
    const announcement = await c.env.DB.prepare(
      "SELECT title, summary, content FROM announcements WHERE id = ?"
    ).bind(id).first();
    if (!announcement) return c.notFound();

    title = announcement.title || "Informasi OSIS";
    content = announcement.content || "";
    description = compactDescription(announcement.summary || announcement.content);
    targetPath = `/informasi#info-${id}`;
  } else if (type === "forum") {
    const thread = await c.env.DB.prepare(
      "SELECT title, content FROM forum_threads WHERE id = ?"
    ).bind(id).first();
    if (!thread) return c.notFound();

    title = thread.title || "Diskusi forum OSIS";
    content = thread.content || "";
    description = compactDescription(thread.content);
    targetPath = `/forum#thread-${id}`;
  } else if (type === "idea") {
    const idea = await c.env.DB.prepare(
      "SELECT title, description FROM ideas WHERE id = ?"
    ).bind(id).first();
    if (!idea) return c.notFound();

    title = idea.title || "Ide siswa";
    content = idea.description || "";
    description = compactDescription(idea.description);
    targetPath = `/bank-ide#idea-${id}`;
  } else if (type === "appreciation") {
    const appreciation = await c.env.DB.prepare(
      "SELECT to_name, message, is_anonymous FROM appreciations WHERE id = ?"
    ).bind(id).first();
    if (!appreciation) return c.notFound();

    title = `Apresiasi untuk ${appreciation.to_name || "teman"}`;
    content = appreciation.message || "";
    description = compactDescription(appreciation.message);
    targetPath = `/apresiasi#apresiasi-${id}`;
  } else {
    return c.notFound();
  }

  const canonicalUrl = `${PUBLIC_SITE_URL}/share/${type}/${id}`;
  const targetUrl = `${PUBLIC_SITE_URL}${targetPath}`;
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeContent = escapeHtml(content.slice(0, 12000));
  const safeImageUrl = escapeHtml(imageUrl);
  const safeCanonicalUrl = escapeHtml(canonicalUrl);
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": type === "announcement" ? "NewsArticle" : "Article",
    headline: title,
    description,
    image: imageUrl,
    url: canonicalUrl,
    articleBody: content.slice(0, 12000),
    publisher: { "@type": "Organization", name: "OSIS SMPN 7 Bangkalan" },
  }).replace(/</g, "\\u003c");

  c.header("Cache-Control", "public, max-age=300");
  return c.html(`<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${safeTitle} | OSIS Spentuba</title>
    <meta name="description" content="${safeDescription}">
    <link rel="canonical" href="${safeCanonicalUrl}">
    <meta property="og:type" content="article">
    <meta property="og:title" content="${safeTitle}">
    <meta property="og:description" content="${safeDescription}">
    <meta property="og:image" content="${safeImageUrl}">
    <meta property="og:url" content="${safeCanonicalUrl}">
    <meta property="og:site_name" content="OSIS Spentuba">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${safeTitle}">
    <meta name="twitter:description" content="${safeDescription}">
    <meta name="twitter:image" content="${safeImageUrl}">
    <script type="application/ld+json">${jsonLd}</script>
  </head>
  <body>
    <main>
      <h1>${safeTitle}</h1>
      ${hasImage
        ? `<img src="${safeImageUrl}" alt="${safeTitle}" style="max-width:100%;height:auto">`
        : ""}
      <p style="white-space:pre-wrap">${safeContent || safeDescription}</p>
      <a href="${escapeHtml(targetUrl)}">Buka konten di OSIS Spentuba</a>
    </main>
    <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
  </body>
</html>`);
});

app.get("/api/sitemap.xml", async (c) => {
  const [albums, announcements, forumThreads, ideas, appreciations] = await Promise.all([
    c.env.DB.prepare(
      "SELECT id, updated_at FROM albums WHERE expires_at IS NULL OR datetime(expires_at) > datetime('now')"
    ).all(),
    c.env.DB.prepare("SELECT id, updated_at FROM announcements").all(),
    c.env.DB.prepare("SELECT id, updated_at FROM forum_threads").all(),
    c.env.DB.prepare("SELECT id, updated_at FROM ideas").all(),
    c.env.DB.prepare("SELECT id, updated_at FROM appreciations").all(),
  ]);

  const entries: Array<{ url: string; lastmod: string }> = [];
  const addEntries = (type: string, rows: Array<{ id: number; updated_at?: string | null }> = []) => {
    rows.forEach((row) => {
      const lastmod = sitemapLastmod(row.updated_at);
      entries.push({
        url: `${PUBLIC_SITE_URL}/share/${type}/${row.id}`,
        lastmod,
      });
    });
  };

  addEntries("album", albums.results || []);
  addEntries("announcement", announcements.results || []);
  addEntries("forum", forumThreads.results || []);
  addEntries("idea", ideas.results || []);
  addEntries("appreciation", appreciations.results || []);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((entry) => `  <url>
    <loc>${xmlEscape(entry.url)}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ""}
  </url>`).join("\n")}
</urlset>`;

  return c.body(xml, 200, {
    "Cache-Control": "public, max-age=300",
    "Content-Type": "application/xml; charset=utf-8",
  });
});

// Appreciations endpoints
// POST - No auth required, accepts from_user_name from frontend
app.post("/api/appreciations", async (c) => {
  const body = await c.req.json<{
    from_user_name: string;
    to_name: string;
    type: string;
    message?: string;
    is_anonymous?: boolean;
  }>();

  const isAnonymous = Boolean(body.is_anonymous);
  const toName = (body.to_name || "").trim();
  const fromUserName = (body.from_user_name || "").trim();

  if (!toName || (!isAnonymous && !fromUserName)) {
    return c.json({ error: "Missing required fields" }, 400);
  }

  const result = await c.env.DB.prepare(
     `INSERT INTO appreciations (from_user_id, from_user_name, to_name, type, message, is_anonymous)
      VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      "guest",
      isAnonymous ? "Anonim" : fromUserName,
      toName,
      body.type,
      body.message || "",
      isAnonymous ? 1 : 0
    )
    .run();

  return c.json({ success: true, id: result.meta.last_row_id }, 201);
});

app.get("/api/appreciations", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM appreciations ORDER BY created_at DESC LIMIT 50"
  ).all();

  return c.json(results);
});

app.get("/api/appreciations/leaderboard", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT to_name, COUNT(*) as count
     FROM appreciations
     WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')
     GROUP BY to_name
     ORDER BY count DESC
     LIMIT 10`
  ).all();

  return c.json(results);
});

// DELETE appreciation (admin only)
app.delete("/api/appreciations/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();
  
  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const id = c.req.param("id");
  await c.env.DB.prepare("DELETE FROM appreciations WHERE id = ?").bind(id).run();
  
  return c.json({ success: true });
});

// Ideas endpoints
app.post("/api/ideas", async (c) => {
  const body = await c.req.json<{
    user_name: string;
    title: string;
    description: string;
    category: string;
  }>();

  if (!body.title.trim() || !body.user_name.trim()) {
    return c.json({ error: "Missing required fields" }, 400);
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO ideas (user_id, user_name, title, description, category)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(
      "guest",
      body.user_name,
      body.title,
      body.description,
      body.category
    )
    .run();

  return c.json({ success: true, id: result.meta.last_row_id }, 201);
});

app.get("/api/ideas", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM ideas ORDER BY votes DESC, created_at DESC"
  ).all();

  return c.json(results);
});

// DELETE idea (admin only)
app.delete("/api/ideas/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();
  
  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const id = c.req.param("id");
  await c.env.DB.prepare("DELETE FROM ideas WHERE id = ?").bind(id).run();
  
  return c.json({ success: true });
});

// Forum threads endpoints
app.post("/api/forum/threads", async (c) => {
  const body = await c.req.json<{
    user_name: string;
    user_avatar?: string;
    title: string;
    content: string;
    category: string;
  }>();

  if (!body.title.trim() || !body.user_name.trim()) {
    return c.json({ error: "Missing required fields" }, 400);
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO forum_threads (user_id, user_name, user_avatar, title, content, category)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      "guest",
      body.user_name,
      body.user_avatar || "",
      body.title,
      body.content,
      body.category
    )
    .run();

  return c.json({ success: true, id: result.meta.last_row_id }, 201);
});

app.get("/api/forum/threads", async (c) => {
  const category = c.req.query("category");
  
  let query = "SELECT * FROM forum_threads";
  const params: string[] = [];
  
  if (category) {
    query += " WHERE category = ?";
    params.push(category);
  }
  
  query += " ORDER BY is_pinned DESC, created_at DESC";
  
  const { results } = await c.env.DB.prepare(query).bind(...params).all();

  return c.json(results);
});

// DELETE forum thread (admin only)
app.delete("/api/forum/threads/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();
  
  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const id = c.req.param("id");
  await c.env.DB.prepare("DELETE FROM forum_replies WHERE thread_id = ?").bind(id).run();
  await c.env.DB.prepare("DELETE FROM forum_threads WHERE id = ?").bind(id).run();
  
  return c.json({ success: true });
});

app.post("/api/forum/threads/:id/like", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare("UPDATE forum_threads SET likes = COALESCE(likes, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(id)
    .run();

  const thread = await c.env.DB.prepare("SELECT * FROM forum_threads WHERE id = ?").bind(id).first();
  return c.json({ success: true, thread }, 200);
});

app.get("/api/forum/threads/:id/replies", async (c) => {
  const id = c.req.param("id");
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM forum_replies WHERE thread_id = ? ORDER BY created_at ASC"
  ).bind(id).all();

  return c.json(results);
});

app.post("/api/forum/threads/:id/replies", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ user_name: string; content: string }>();

  if (!body.user_name?.trim() || !body.content?.trim()) {
    return c.json({ error: "Missing required fields" }, 400);
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO forum_replies (thread_id, user_name, content)
     VALUES (?, ?, ?)`
  )
    .bind(id, body.user_name.trim(), body.content.trim())
    .run();

  await c.env.DB.prepare(
    "UPDATE forum_threads SET replies = COALESCE(replies, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
  )
    .bind(id)
    .run();

  const reply = await c.env.DB.prepare("SELECT * FROM forum_replies WHERE id = ?").bind(result.meta.last_row_id).first();
  return c.json({ success: true, reply }, 201);
});

app.post("/api/forum/replies/:id/like", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare("UPDATE forum_replies SET likes = COALESCE(likes, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(id)
    .run();

  const reply = await c.env.DB.prepare("SELECT * FROM forum_replies WHERE id = ?").bind(id).first();
  return c.json({ success: true, reply }, 200);
});

// Album kegiatan endpoints
app.get("/api/albums", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();
  const shouldIncludeExpired = code === adminCode;

  const query = shouldIncludeExpired
    ? "SELECT * FROM albums ORDER BY created_at DESC"
    : "SELECT * FROM albums WHERE expires_at IS NULL OR datetime(expires_at) > datetime('now') ORDER BY created_at DESC";

  const { results } = await c.env.DB.prepare(query).all();

  return c.json(results.map(mapAlbumRow));
});

app.post("/api/albums", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();

  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const body = await c.req.json<{
    title: string;
    date: string;
    location: string;
    description: string;
    photos?: string[];
    videos?: string[];
    visibility_days?: number | null;
  }>();

  if (!body.title?.trim() || !body.date?.trim() || !body.location?.trim() || !body.description?.trim()) {
    return c.json({ error: "Missing required fields" }, 400);
  }

  const photos = JSON.stringify(parseStoredList(body.photos));
  const videos = JSON.stringify(parseStoredList(body.videos));
  const visibilityDays = parseVisibilityDays(body.visibility_days);
  const expiresAt = computeExpiresAtIso(visibilityDays);

  const result = await c.env.DB.prepare(
    `INSERT INTO albums (title, date, location, description, photos_json, videos_json, visibility_days, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(body.title.trim(), body.date.trim(), body.location.trim(), body.description.trim(), photos, videos, visibilityDays, expiresAt)
    .run();

  const album = await c.env.DB.prepare("SELECT * FROM albums WHERE id = ?").bind(result.meta.last_row_id).first();
  return c.json({ success: true, album: mapAlbumRow(album) }, 201);
});

app.patch("/api/albums/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();

  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const id = c.req.param("id");
  const body = await c.req.json<{
    title: string;
    date: string;
    location: string;
    description: string;
    photos?: string[];
    videos?: string[];
    visibility_days?: number | null;
  }>();

  if (!body.title?.trim() || !body.date?.trim() || !body.location?.trim() || !body.description?.trim()) {
    return c.json({ error: "Missing required fields" }, 400);
  }

  const visibilityDays = parseVisibilityDays(body.visibility_days);
  const expiresAt = computeExpiresAtIso(visibilityDays);

  await c.env.DB.prepare(
    `UPDATE albums
     SET title = ?, date = ?, location = ?, description = ?, photos_json = ?, videos_json = ?, visibility_days = ?, expires_at = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  )
    .bind(
      body.title.trim(),
      body.date.trim(),
      body.location.trim(),
      body.description.trim(),
      JSON.stringify(parseStoredList(body.photos)),
      JSON.stringify(parseStoredList(body.videos)),
      visibilityDays,
      expiresAt,
      id
    )
    .run();

  const album = await c.env.DB.prepare("SELECT * FROM albums WHERE id = ?").bind(id).first();
  return c.json({ success: true, album: mapAlbumRow(album) }, 200);
});

app.delete("/api/albums/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();

  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const id = c.req.param("id");
  await c.env.DB.prepare("DELETE FROM album_comments WHERE album_id = ?").bind(id).run();
  await c.env.DB.prepare("DELETE FROM albums WHERE id = ?").bind(id).run();
  return c.json({ success: true });
});

app.post("/api/albums/:id/like", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare("UPDATE albums SET likes = COALESCE(likes, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(id)
    .run();

  const album = await c.env.DB.prepare("SELECT * FROM albums WHERE id = ?").bind(id).first();
  return c.json({ success: true, album: mapAlbumRow(album) }, 200);
});

app.post("/api/albums/:id/share", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare("UPDATE albums SET shares = COALESCE(shares, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(id)
    .run();

  const album = await c.env.DB.prepare("SELECT * FROM albums WHERE id = ?").bind(id).first();
  return c.json({ success: true, album: mapAlbumRow(album) }, 200);
});

app.get("/api/albums/:id/comments", async (c) => {
  const id = c.req.param("id");
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM album_comments WHERE album_id = ? ORDER BY created_at ASC"
  ).bind(id).all();

  return c.json(results);
});

app.post("/api/albums/:id/comments", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ user_name: string; message: string }>();

  if (!body.user_name?.trim() || !body.message?.trim()) {
    return c.json({ error: "Missing required fields" }, 400);
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO album_comments (album_id, user_name, message)
     VALUES (?, ?, ?)`
  )
    .bind(id, body.user_name.trim(), body.message.trim())
    .run();

  await c.env.DB.prepare(
    "UPDATE albums SET comments_count = COALESCE(comments_count, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
  )
    .bind(id)
    .run();

  const comment = await c.env.DB.prepare("SELECT * FROM album_comments WHERE id = ?").bind(result.meta.last_row_id).first();
  return c.json({ success: true, comment }, 201);
});

app.post("/api/albums/comments/:id/like", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare("UPDATE album_comments SET likes = COALESCE(likes, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(id)
    .run();

  const comment = await c.env.DB.prepare("SELECT * FROM album_comments WHERE id = ?").bind(id).first();
  return c.json({ success: true, comment }, 200);
});

// Bullying reports endpoints
app.post("/api/bullying-reports", async (c) => {
  const body = await c.req.json<{
    report_category?: string;
    reporter_name: string;
    reporter_phone?: string;
    incident_description: string;
    incident_date?: string;
    incident_location?: string;
    evidence_files?: Array<{ name: string; type: string; data: string }>;
  }>();

  if (!body.reporter_name.trim() || !body.incident_description.trim()) {
    return c.json({ error: "Missing required fields" }, 400);
  }

  const evidenceFiles = Array.isArray(body.evidence_files) ? body.evidence_files.slice(0, 6) : [];
  const reportCategory = normalizeReportCategory(body.report_category);
  const evidencePayload = JSON.stringify(
    evidenceFiles
      .filter((file) => typeof file?.name === "string" && typeof file?.data === "string")
      .map((file) => ({
        name: file.name,
        type: file.type || "application/octet-stream",
        data: file.data,
      }))
  );

  let result;

  try {
    result = await c.env.DB.prepare(
      `INSERT INTO bullying_reports (reporter_name, reporter_phone, incident_description, incident_date, incident_location, evidence_files, report_category, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        body.reporter_name,
        body.reporter_phone || "",
        body.incident_description,
        body.incident_date || new Date().toISOString(),
        body.incident_location || "",
        evidencePayload,
        reportCategory,
        "baru"
      )
      .run();
  } catch {
    // Backward compatibility for databases that have not applied new report columns yet.
    result = await c.env.DB.prepare(
      `INSERT INTO bullying_reports (reporter_name, incident_description, incident_date, incident_location, status)
       VALUES (?, ?, ?, ?, ?)`
    )
      .bind(
        body.reporter_name,
        body.incident_description,
        body.incident_date || new Date().toISOString(),
        body.incident_location || "",
        "baru"
      )
      .run();
  }

  return c.json({ success: true, id: result.meta.last_row_id }, 201);
});

app.get("/api/bullying-reports", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();
  
  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const { results } = await c.env.DB.prepare(
    "SELECT * FROM bullying_reports ORDER BY created_at DESC"
  ).all();

  const normalized = (results || []).map((report: any) => {
    let parsedEvidenceFiles: Array<{ name: string; type: string; data: string }> = [];

    if (typeof report?.evidence_files === "string" && report.evidence_files.trim().length > 0) {
      try {
        const parsed = JSON.parse(report.evidence_files);
        if (Array.isArray(parsed)) {
          parsedEvidenceFiles = parsed.filter((file) => typeof file?.name === "string" && typeof file?.data === "string");
        }
      } catch {
        parsedEvidenceFiles = [];
      }
    }

    return {
      ...report,
      report_category: normalizeReportCategory(report?.report_category || report?.category),
      evidence_files: parsedEvidenceFiles,
    };
  });

  return c.json(normalized);
});

app.delete("/api/bullying-reports/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();

  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const id = c.req.param("id");
  await c.env.DB.prepare("DELETE FROM bullying_reports WHERE id = ?").bind(id).run();

  return c.json({ success: true });
});

// Update bullying report status (admin only)
app.patch("/api/bullying-reports/:id", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();
  
  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const id = c.req.param("id");
  const body = await c.req.json<{ status: string }>();
  
  await c.env.DB.prepare("UPDATE bullying_reports SET status = ? WHERE id = ?")
    .bind(body.status, id)
    .run();
  
  return c.json({ success: true });
});

// Analytics endpoints (admin only)
app.get("/api/admin/stats", async (c) => {
  const adminCode = c.env.ADMIN_ACCESS_CODE?.trim() || DEFAULT_ADMIN_CODE;
  const code = (c.req.query("admin_code") || c.req.header("X-Admin-Code") || "").toString().trim();
  
  if (code !== adminCode) {
    return c.json({ error: "Invalid admin code" }, 401);
  }

  const [apprCount, ideasCount, forumCount, reportsCount] = await Promise.all([
    c.env.DB.prepare("SELECT COUNT(*) as count FROM appreciations").first(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM ideas").first(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM forum_threads").first(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM bullying_reports").first(),
  ]);

  return c.json({
    appreciations: (apprCount as any).count,
    ideas: (ideasCount as any).count,
    forumThreads: (forumCount as any).count,
    bullyingReports: (reportsCount as any).count,
  });
});

export default app;
