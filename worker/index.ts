import { Hono } from "hono";
import type { Context, Next } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}

type Variables = {
  voterId: string;
};

type AppEnv = { Bindings: Env; Variables: Variables };
type AppContext = Context<AppEnv>;

type College = "yuanjing" | "dayuan";

type NoteRow = {
  id: string;
  course: string;
  body: string;
  tag: "water" | "hard" | "useful";
  college: College;
  is_seed: number;
  created_at: string;
  yes: number;
  no: number;
  comment_count: number;
  my_vote: "yes" | "no" | null;
  total?: number;
};

type CommentRow = {
  id: string;
  note_id: string;
  body: string;
  status: "visible" | "hidden";
  is_seed: number;
  created_at: string;
};

type AdminNoteRow = NoteRow & {
  status: "visible" | "hidden";
  course_key: string;
};

const app = new Hono<AppEnv>();

const VOTER_COOKIE = "kj_voter";
const ADMIN_COOKIE = "kj_admin";
const VOTER_MAX_AGE = 60 * 60 * 24 * 365;
const ADMIN_MAX_AGE = 60 * 60 * 8;
const MAX_BODY = 70;
const MAX_COURSE = 30;
const MAX_COMMENT = 100;

const encoder = new TextEncoder();

function bytesToB64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function hmac(secretValue: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secretValue),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return bytesToB64url(new Uint8Array(signature));
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function secret(c: AppContext): string {
  return c.env.SESSION_SECRET ?? "";
}

async function readVoter(c: AppContext): Promise<string> {
  const raw = getCookie(c, VOTER_COOKIE);
  if (raw) {
    const [id, signature] = raw.split(".");
    if (id && signature) {
      const expected = await hmac(secret(c), `voter:${id}`);
      if (safeEqual(signature, expected)) return id;
    }
  }
  return "";
}

async function setVoterCookie(c: AppContext, id: string): Promise<void> {
  const signature = await hmac(secret(c), `voter:${id}`);
  setCookie(c, VOTER_COOKIE, `${id}.${signature}`, {
    httpOnly: true,
    sameSite: "Lax",
    secure: new URL(c.req.url).protocol === "https:",
    path: "/",
    maxAge: VOTER_MAX_AGE,
  });
}

async function makeSession(c: AppContext): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE;
  const signature = await hmac(secret(c), `admin:${expires}`);
  return `${expires}.${signature}`;
}

async function hasSession(c: AppContext): Promise<boolean> {
  const raw = getCookie(c, ADMIN_COOKIE);
  if (!raw) return false;
  const [expiresRaw, signature] = raw.split(".");
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires <= Math.floor(Date.now() / 1000)) return false;
  const expected = await hmac(secret(c), `admin:${expires}`);
  return safeEqual(signature ?? "", expected);
}

function apiError(
  c: AppContext,
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
) {
  return c.json({ error: { code, message }, ...extra }, status as never);
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...cleaned].slice(0, max).join("");
}

function charLength(value: string): number {
  return [...value].length;
}

function normalizeCourse(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

function publicNote(row: NoteRow) {
  return {
    id: row.id,
    course: row.course,
    body: row.body,
    tag: row.tag,
    college: row.college,
    isSeed: Boolean(row.is_seed),
    createdAt: row.created_at,
    yes: Number(row.yes ?? 0),
    no: Number(row.no ?? 0),
    commentCount: Number(row.comment_count ?? 0),
    myVote: row.my_vote ?? null,
  };
}

function publicComment(row: CommentRow) {
  return {
    id: row.id,
    body: row.body,
    isSeed: Boolean(row.is_seed),
    createdAt: row.created_at,
  };
}

async function findNote(c: AppContext, id: string, voterId: string) {
  return c.env.DB.prepare(
    `SELECT n.id, n.course, n.body, n.tag, n.college, n.is_seed, n.created_at,
       n.demo_yes + (SELECT COUNT(*) FROM votes v WHERE v.note_id = n.id AND v.value = 'yes') AS yes,
       n.demo_no + (SELECT COUNT(*) FROM votes v WHERE v.note_id = n.id AND v.value = 'no') AS no,
       (SELECT COUNT(*) FROM comments c WHERE c.note_id = n.id AND c.status = 'visible') AS comment_count,
       (SELECT v.value FROM votes v WHERE v.note_id = n.id AND v.voter_id = ?) AS my_vote
     FROM notes n
     WHERE n.id = ? AND n.status = 'visible'`,
  )
    .bind(voterId, id)
    .first<NoteRow>();
}

/* ---------- security + anonymous voter ---------- */

app.use("*", async (c, next) => {
  if (!secret(c)) {
    return apiError(c, 503, "not_configured", "站点还未完成配置（缺少 SESSION_SECRET）。");
  }

  let voterId = await readVoter(c);
  if (!voterId) {
    voterId = crypto.randomUUID();
    await setVoterCookie(c, voterId);
  }
  c.set("voterId", voterId);

  await next();

  const headers = c.res.headers;
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("X-Frame-Options", "DENY");
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
  if (new URL(c.req.url).protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  if (c.req.path.startsWith("/api/")) {
    headers.set("Cache-Control", "no-store");
  } else if (c.req.path.startsWith("/assets/")) {
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
  } else {
    headers.set("Cache-Control", "no-cache");
  }
});

function sameOrigin(c: AppContext): boolean {
  const origin = c.req.header("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(c.req.url).origin;
  } catch {
    return false;
  }
}

app.use("/api/*", async (c, next) => {
  if (c.req.method !== "GET" && c.req.method !== "HEAD" && !sameOrigin(c)) {
    return apiError(c, 403, "bad_origin", "请求来源不被允许。");
  }
  await next();
});

/* ---------- public API ---------- */

app.get("/api/health", (c) => c.json({ ok: true, service: "kejian-zhitiao" }));

app.get("/api/meta", async (c) => {
  const counts = await c.env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM notes WHERE status = 'visible') AS notes,
       (SELECT COUNT(DISTINCT college || '|' || course_key) FROM notes WHERE status = 'visible') AS courses,
       (
         (SELECT COALESCE(SUM(demo_yes + demo_no), 0) FROM notes WHERE status = 'visible') +
         (SELECT COUNT(*) FROM votes v JOIN notes n ON n.id = v.note_id WHERE n.status = 'visible')
       ) AS votes,
       (SELECT COUNT(*) FROM notes WHERE status = 'visible' AND is_seed = 1) AS seed_notes,
       (SELECT COUNT(*) FROM notes WHERE status = 'visible' AND college = 'yuanjing') AS yuanjing,
       (SELECT COUNT(*) FROM notes WHERE status = 'visible' AND college = 'dayuan') AS dayuan`,
  ).first<{
    notes: number;
    courses: number;
    votes: number;
    seed_notes: number;
    yuanjing: number;
    dayuan: number;
  }>();

  const courses = await c.env.DB.prepare(
    `SELECT course, COUNT(*) AS count
     FROM notes
     WHERE status = 'visible'
     GROUP BY course_key
     ORDER BY count DESC, MAX(created_at) DESC
     LIMIT 7`,
  ).all<{ course: string; count: number }>();

  return c.json({
    notes: Number(counts?.notes ?? 0),
    courses: Number(counts?.courses ?? 0),
    votes: Number(counts?.votes ?? 0),
    seedNotes: Number(counts?.seed_notes ?? 0),
    collegeCounts: {
      all: Number(counts?.notes ?? 0),
      yuanjing: Number(counts?.yuanjing ?? 0),
      dayuan: Number(counts?.dayuan ?? 0),
    },
    topCourses: courses.results ?? [],
  });
});

app.get("/api/notes", async (c) => {
  const voterId = c.get("voterId");
  const q = cleanText(c.req.query("q"), 50);
  const tag = c.req.query("tag");
  const college = c.req.query("college");
  const sort = c.req.query("sort") ?? "new";
  const limit = Math.min(Math.max(Number(c.req.query("limit")) || 24, 1), 60);
  const offset = Math.min(Math.max(Number(c.req.query("offset")) || 0, 0), 5000);

  const where: string[] = ["n.status = 'visible'"];
  const bindings: unknown[] = [voterId];

  if (q) {
    const pattern = `%${escapeLike(q)}%`;
    where.push("(n.course LIKE ? ESCAPE '\\' OR n.body LIKE ? ESCAPE '\\')");
    bindings.push(pattern, pattern);
  }

  if (tag === "water" || tag === "hard" || tag === "useful") {
    where.push("n.tag = ?");
    bindings.push(tag);
  }

  if (college === "yuanjing" || college === "dayuan") {
    where.push("n.college = ?");
    bindings.push(college);
  }

  let order = "base.created_at DESC";
  if (sort === "verified") {
    order = "(base.yes + base.no) DESC, base.created_at DESC";
  } else if (sort === "contested") {
    order =
      "(MIN(base.yes, base.no) * 1.0 / (base.yes + base.no + 1)) DESC, (base.yes + base.no) DESC, base.created_at DESC";
  }

  const statement = c.env.DB.prepare(
    `WITH base AS (
       SELECT n.id, n.course, n.body, n.tag, n.college, n.is_seed, n.created_at,
         n.demo_yes + (SELECT COUNT(*) FROM votes v WHERE v.note_id = n.id AND v.value = 'yes') AS yes,
         n.demo_no + (SELECT COUNT(*) FROM votes v WHERE v.note_id = n.id AND v.value = 'no') AS no,
         (SELECT COUNT(*) FROM comments c WHERE c.note_id = n.id AND c.status = 'visible') AS comment_count,
         (SELECT v.value FROM votes v WHERE v.note_id = n.id AND v.voter_id = ?) AS my_vote
       FROM notes n
       WHERE ${where.join(" AND ")}
     )
     SELECT base.*, COUNT(*) OVER() AS total
     FROM base
     ORDER BY ${order}
     LIMIT ? OFFSET ?`,
  ).bind(...bindings, limit, offset);

  const result = await statement.all<NoteRow>();
  const total = Number(result.results[0]?.total ?? 0);
  return c.json({
    notes: result.results.map(publicNote),
    total,
    hasMore: offset + result.results.length < total,
    limit,
    offset,
  });
});

app.post("/api/notes", async (c) => {
  const voterId = c.get("voterId");
  let payload: Record<string, unknown>;
  try {
    payload = await c.req.json<Record<string, unknown>>();
  } catch {
    return apiError(c, 400, "bad_json", "请求格式不正确。");
  }

  if (cleanText(payload.website, 100)) {
    return apiError(c, 400, "spam", "提交失败，请稍后再试。");
  }

  const course = cleanText(payload.course, MAX_COURSE + 1);
  const body = cleanText(payload.body, MAX_BODY + 1);
  const tag = payload.tag;
  const college = payload.college;

  if (charLength(course) < 2 || charLength(course) > MAX_COURSE) {
    return apiError(c, 400, "bad_course", `课程名需要在 2–${MAX_COURSE} 个字之间。`);
  }
  if (charLength(body) < 4 || charLength(body) > MAX_BODY) {
    return apiError(c, 400, "bad_body", `一句话需要在 4–${MAX_BODY} 个字之间。`);
  }
  if (tag !== "water" && tag !== "hard" && tag !== "useful") {
    return apiError(c, 400, "bad_tag", "请选择一个标签。");
  }
  if (college !== "yuanjing" && college !== "dayuan") {
    return apiError(c, 400, "bad_college", "请选择这张纸条属于远景还是大院。");
  }

  const creatorHash = await hmac(secret(c), `creator:${voterId}`);
  const recent = await c.env.DB.prepare(
    `SELECT COUNT(*) AS count FROM notes
     WHERE creator_hash = ? AND created_at > ?`,
  )
    .bind(creatorHash, new Date(Date.now() - 10 * 60 * 1000).toISOString())
    .first<{ count: number }>();

  if (Number(recent?.count ?? 0) >= 5) {
    return apiError(c, 429, "rate_limited", "贴得有点快，十分钟后再来吧。");
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const courseKey = normalizeCourse(course);

  try {
    await c.env.DB.prepare(
      `INSERT INTO notes
        (id, course, course_key, body, tag, status, is_seed, demo_yes, demo_no, creator_hash, created_at, updated_at, college)
       VALUES (?, ?, ?, ?, ?, 'visible', 0, 0, 0, ?, ?, ?, ?)`,
    )
      .bind(id, course, courseKey, body, tag, creatorHash, now, now, college)
      .run();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("UNIQUE")) {
      return apiError(c, 409, "duplicate", "这张纸条你已经贴过一次啦。");
    }
    throw error;
  }

  const note = await findNote(c, id, voterId);
  return c.json({ note: note ? publicNote(note) : null }, 201);
});

app.post("/api/notes/:id/vote", async (c) => {
  const voterId = c.get("voterId");
  const id = c.req.param("id");
  let payload: { value?: unknown };
  try {
    payload = await c.req.json();
  } catch {
    return apiError(c, 400, "bad_json", "请求格式不正确。");
  }

  const value = payload.value;
  if (value !== "yes" && value !== "no") {
    return apiError(c, 400, "bad_vote", "只能选择「真的」或「过时了」。");
  }

  const note = await findNote(c, id, voterId);
  if (!note) {
    return apiError(c, 404, "not_found", "这张纸条已经不在墙上了。");
  }

  try {
    await c.env.DB.prepare(
      `INSERT INTO votes (note_id, voter_id, value, created_at) VALUES (?, ?, ?, ?)`,
    )
      .bind(id, voterId, value, new Date().toISOString())
      .run();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("UNIQUE") || message.includes("PRIMARY")) {
      const current = await findNote(c, id, voterId);
      return apiError(c, 409, "already_voted", "一张纸条只能投一次，你已经投过啦。", {
        note: current ? publicNote(current) : null,
      });
    }
    throw error;
  }

  const current = await findNote(c, id, voterId);
  return c.json({ note: current ? publicNote(current) : null });
});

app.get("/api/notes/:id/comments", async (c) => {
  const id = c.req.param("id");
  const note = await c.env.DB.prepare(
    `SELECT id FROM notes WHERE id = ? AND status = 'visible'`,
  )
    .bind(id)
    .first<{ id: string }>();

  if (!note) {
    return apiError(c, 404, "not_found", "这张纸条已经不在墙上了。");
  }

  const result = await c.env.DB.prepare(
    `SELECT id, note_id, body, status, is_seed, created_at
     FROM comments
     WHERE note_id = ? AND status = 'visible'
     ORDER BY created_at ASC
     LIMIT 80`,
  )
    .bind(id)
    .all<CommentRow>();

  return c.json({ comments: (result.results ?? []).map(publicComment) });
});

app.post("/api/notes/:id/comments", async (c) => {
  const voterId = c.get("voterId");
  const id = c.req.param("id");
  let payload: Record<string, unknown>;
  try {
    payload = await c.req.json<Record<string, unknown>>();
  } catch {
    return apiError(c, 400, "bad_json", "请求格式不正确。");
  }

  if (cleanText(payload.website, 100)) {
    return apiError(c, 400, "spam", "提交失败，请稍后再试。");
  }

  const body = cleanText(payload.body, MAX_COMMENT + 1);
  if (charLength(body) < 2 || charLength(body) > MAX_COMMENT) {
    return apiError(c, 400, "bad_comment", `留言需要在 2–${MAX_COMMENT} 个字之间。`);
  }

  const note = await findNote(c, id, voterId);
  if (!note) {
    return apiError(c, 404, "not_found", "这张纸条已经不在墙上了。");
  }

  const creatorHash = await hmac(secret(c), `creator:${voterId}`);
  const recent = await c.env.DB.prepare(
    `SELECT COUNT(*) AS count FROM comments
     WHERE creator_hash = ? AND created_at > ?`,
  )
    .bind(creatorHash, new Date(Date.now() - 10 * 60 * 1000).toISOString())
    .first<{ count: number }>();

  if (Number(recent?.count ?? 0) >= 8) {
    return apiError(c, 429, "rate_limited", "留言有点快，十分钟后再来吧。");
  }

  const commentId = crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    await c.env.DB.prepare(
      `INSERT INTO comments (id, note_id, body, status, is_seed, creator_hash, created_at)
       VALUES (?, ?, ?, 'visible', 0, ?, ?)`,
    )
      .bind(commentId, id, body, creatorHash, now)
      .run();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("UNIQUE")) {
      return apiError(c, 409, "duplicate_comment", "这句话你已经留过啦。");
    }
    throw error;
  }

  const comment = await c.env.DB.prepare(
    `SELECT id, note_id, body, status, is_seed, created_at FROM comments WHERE id = ?`,
  )
    .bind(commentId)
    .first<CommentRow>();

  return c.json({ comment: comment ? publicComment(comment) : null }, 201);
});

/* ---------- admin ---------- */

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function clientKey(c: AppContext): string {
  return c.req.header("CF-Connecting-IP") ?? c.req.header("X-Forwarded-For") ?? "local";
}

app.get("/api/admin/session", async (c) => {
  return c.json({ authenticated: await hasSession(c) });
});

app.post("/api/admin/login", async (c) => {
  const adminPassword = c.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return apiError(c, 503, "no_admin", "管理密码还未配置。");
  }

  const key = clientKey(c);
  const now = Date.now();
  const attempt = loginAttempts.get(key);
  if (attempt && attempt.resetAt > now && attempt.count >= 8) {
    return apiError(c, 429, "too_many_attempts", "尝试次数太多，请 15 分钟后再试。");
  }

  let payload: { password?: unknown };
  try {
    payload = await c.req.json();
  } catch {
    return apiError(c, 400, "bad_json", "请求格式不正确。");
  }

  const password = typeof payload.password === "string" ? payload.password : "";
  const [given, expected] = await Promise.all([
    hmac(secret(c), `password:${password}`),
    hmac(secret(c), `password:${adminPassword}`),
  ]);

  if (!safeEqual(given, expected)) {
    if (!attempt || attempt.resetAt <= now) {
      loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    } else {
      attempt.count += 1;
    }
    return apiError(c, 401, "wrong_password", "密码不对。");
  }

  loginAttempts.delete(key);
  const token = await makeSession(c);
  setCookie(c, ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "Strict",
    secure: new URL(c.req.url).protocol === "https:",
    path: "/",
    maxAge: ADMIN_MAX_AGE,
  });
  return c.json({ ok: true });
});

app.post("/api/admin/logout", (c) => {
  deleteCookie(c, ADMIN_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

async function requireAdmin(c: AppContext, next: Next) {
  if (!(await hasSession(c))) {
    return apiError(c, 401, "unauthorized", "请先登录管理后台。");
  }
  await next();
}

app.use("/api/admin/notes*", requireAdmin);
app.use("/api/admin/comments*", requireAdmin);
app.use("/api/admin/seed*", requireAdmin);

app.get("/api/admin/notes", async (c) => {
  const q = cleanText(c.req.query("q"), 50);
  const status = c.req.query("status");
  const where: string[] = ["1 = 1"];
  const bindings: unknown[] = [];

  if (q) {
    const pattern = `%${escapeLike(q)}%`;
    where.push("(n.course LIKE ? ESCAPE '\\' OR n.body LIKE ? ESCAPE '\\')");
    bindings.push(pattern, pattern);
  }
  if (status === "visible" || status === "hidden") {
    where.push("n.status = ?");
    bindings.push(status);
  }

  const result = await c.env.DB.prepare(
    `SELECT n.id, n.course, n.body, n.tag, n.college, n.status, n.is_seed, n.course_key, n.created_at,
       n.demo_yes + (SELECT COUNT(*) FROM votes v WHERE v.note_id = n.id AND v.value = 'yes') AS yes,
       n.demo_no + (SELECT COUNT(*) FROM votes v WHERE v.note_id = n.id AND v.value = 'no') AS no,
       (SELECT COUNT(*) FROM comments c WHERE c.note_id = n.id) AS comment_count,
       NULL AS my_vote
     FROM notes n
     WHERE ${where.join(" AND ")}
     ORDER BY n.created_at DESC
     LIMIT 300`,
  )
    .bind(...bindings)
    .all<AdminNoteRow>();

  const counts = await c.env.DB.prepare(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN status = 'visible' THEN 1 ELSE 0 END) AS visible,
       SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS hidden,
       SUM(CASE WHEN is_seed = 1 THEN 1 ELSE 0 END) AS seeds
     FROM notes`,
  ).first<{ total: number; visible: number; hidden: number; seeds: number }>();

  return c.json({
    notes: (result.results ?? []).map((row) => ({
      ...publicNote(row),
      status: row.status,
    })),
    counts: {
      total: Number(counts?.total ?? 0),
      visible: Number(counts?.visible ?? 0),
      hidden: Number(counts?.hidden ?? 0),
      seeds: Number(counts?.seeds ?? 0),
    },
  });
});

app.patch("/api/admin/notes/:id", requireAdmin, async (c) => {
  const id = c.req.param("id");
  let payload: { status?: unknown };
  try {
    payload = await c.req.json();
  } catch {
    return apiError(c, 400, "bad_json", "请求格式不正确。");
  }
  const status = payload.status;
  if (status !== "visible" && status !== "hidden") {
    return apiError(c, 400, "bad_status", "无效的状态。");
  }

  const result = await c.env.DB.prepare(
    `UPDATE notes SET status = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(status, new Date().toISOString(), id)
    .run();

  if (!result.meta.changes) {
    return apiError(c, 404, "not_found", "没有找到这张纸条。");
  }
  return c.json({ ok: true, status });
});

app.get("/api/admin/comments", async (c) => {
  const noteId = cleanText(c.req.query("note_id"), 80);
  if (!noteId) {
    return apiError(c, 400, "bad_note", "缺少纸条 ID。");
  }

  const result = await c.env.DB.prepare(
    `SELECT id, note_id, body, status, is_seed, created_at
     FROM comments
     WHERE note_id = ?
     ORDER BY created_at ASC
     LIMIT 200`,
  )
    .bind(noteId)
    .all<CommentRow>();

  return c.json({
    comments: (result.results ?? []).map((row) => ({
      ...publicComment(row),
      status: row.status,
    })),
  });
});

app.patch("/api/admin/comments/:id", requireAdmin, async (c) => {
  const id = c.req.param("id");
  let payload: { status?: unknown };
  try {
    payload = await c.req.json();
  } catch {
    return apiError(c, 400, "bad_json", "请求格式不正确。");
  }
  const status = payload.status;
  if (status !== "visible" && status !== "hidden") {
    return apiError(c, 400, "bad_status", "无效的状态。");
  }

  const result = await c.env.DB.prepare(
    `UPDATE comments SET status = ? WHERE id = ?`,
  )
    .bind(status, id)
    .run();

  if (!result.meta.changes) {
    return apiError(c, 404, "not_found", "没有找到这条留言。");
  }
  return c.json({ ok: true, status });
});

app.post("/api/admin/seed/clear", requireAdmin, async (c) => {
  const seeds = await c.env.DB.prepare(
    `SELECT COUNT(*) AS count FROM notes WHERE is_seed = 1`,
  ).first<{ count: number }>();

  await c.env.DB.batch([
    c.env.DB.prepare(
      `DELETE FROM comments
       WHERE is_seed = 1 OR note_id IN (SELECT id FROM notes WHERE is_seed = 1)`,
    ),
    c.env.DB.prepare(
      `DELETE FROM votes WHERE note_id IN (SELECT id FROM notes WHERE is_seed = 1)`,
    ),
    c.env.DB.prepare(`DELETE FROM notes WHERE is_seed = 1`),
  ]);

  return c.json({ ok: true, removed: Number(seeds?.count ?? 0) });
});

/* ---------- static assets ---------- */

app.all("*", async (c) => {
  const assetResponse = await c.env.ASSETS.fetch(c.req.raw);
  return new Response(assetResponse.body, {
    status: assetResponse.status,
    statusText: assetResponse.statusText,
    headers: new Headers(assetResponse.headers),
  });
});

app.notFound((c) => {
  if (c.req.path.startsWith("/api/")) {
    return apiError(c, 404, "not_found", "接口不存在。");
  }
  return c.text("Not found", 404);
});

app.onError((error, c) => {
  console.error("[kejian-zhitiao]", error);
  return apiError(c, 500, "server_error", "服务器开小差了，请稍后再试。");
});

export default app;
