import { ApiError } from "./errors";
import { mockApi } from "./mockApi";

export { ApiError };
export const PREVIEW = import.meta.env.VITE_PREVIEW === "1";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers ?? {}),
    },
  });

  let data: Record<string, unknown> = {};
  try {
    data = await response.json();
  } catch {
    // ignore malformed error responses
  }

  if (!response.ok) {
    const error = (data.error ?? {}) as { code?: string; message?: string };
    throw new ApiError(
      error.message ?? "请求失败，请稍后再试。",
      error.code ?? "error",
      response.status,
      data,
    );
  }

  return data as T;
}

const realApi = {
  meta: () => request<import("./types").Meta>("/api/meta"),

  notes: (params: {
    q?: string;
    tag?: string;
    college?: string;
    sort?: string;
    limit?: number;
    offset?: number;
  }) => {
    const search = new URLSearchParams();
    if (params.q) search.set("q", params.q);
    if (params.tag && params.tag !== "all") search.set("tag", params.tag);
    if (params.college && params.college !== "all") search.set("college", params.college);
    if (params.sort) search.set("sort", params.sort);
    if (params.limit) search.set("limit", String(params.limit));
    if (params.offset) search.set("offset", String(params.offset));
    return request<import("./types").NotesResponse>(`/api/notes?${search.toString()}`);
  },

  createNote: (payload: {
    course: string;
    body: string;
    tag: string;
    college: string;
    website?: string;
  }) =>
    request<{ note: import("./types").Note }>("/api/notes", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  vote: (id: string, value: "yes" | "no") =>
    request<{ note: import("./types").Note }>(`/api/notes/${id}/vote`, {
      method: "POST",
      body: JSON.stringify({ value }),
    }),

  comments: (noteId: string) =>
    request<{ comments: import("./types").Comment[] }>(`/api/notes/${noteId}/comments`),

  createComment: (noteId: string, body: string, website = "") =>
    request<{ comment: import("./types").Comment }>(`/api/notes/${noteId}/comments`, {
      method: "POST",
      body: JSON.stringify({ body, website }),
    }),

  adminSession: () =>
    request<{ authenticated: boolean }>("/api/admin/session"),

  adminLogin: (password: string) =>
    request<{ ok: boolean }>("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),

  adminLogout: () =>
    request<{ ok: boolean }>("/api/admin/logout", { method: "POST" }),

  adminNotes: (params: { q?: string; status?: string }) => {
    const search = new URLSearchParams();
    if (params.q) search.set("q", params.q);
    if (params.status && params.status !== "all") search.set("status", params.status);
    return request<{
      notes: import("./types").Note[];
      counts: import("./types").AdminCounts;
    }>(`/api/admin/notes?${search.toString()}`);
  },

  adminComments: (noteId: string) =>
    request<{ comments: import("./types").Comment[] }>(
      `/api/admin/comments?note_id=${encodeURIComponent(noteId)}`,
    ),

  setCommentStatus: (id: string, status: "visible" | "hidden") =>
    request<{ ok: boolean; status: string }>(`/api/admin/comments/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  setNoteStatus: (id: string, status: "visible" | "hidden") =>
    request<{ ok: boolean; status: string }>(`/api/admin/notes/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  clearSeeds: () =>
    request<{ ok: boolean; removed: number }>("/api/admin/seed/clear", {
      method: "POST",
    }),
};

export const api = PREVIEW ? mockApi : realApi;
