import { Fragment, useCallback, useEffect, useState } from "react";
import { api, ApiError, PREVIEW } from "./api";
import type { AdminCounts, Comment, Note } from "./types";
import { COLLEGES, TAGS, formatNumber, formatRelative } from "./lib";
import { Brand } from "./components/Header";
import { Icon, TagIcon } from "./components/Icons";

type StatusFilter = "all" | "visible" | "hidden";

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [counts, setCounts] = useState<AdminCounts | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [expandedNote, setExpandedNote] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState("");
  const [commentBusy, setCommentBusy] = useState<string | null>(null);
  const debouncedQuery = useDebounced(query, 250);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.adminNotes({ q: debouncedQuery, status });
      setNotes(data.notes);
      setCounts(data.counts);
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401) {
        setAuthed(false);
      } else {
        setError(loadError instanceof ApiError ? loadError.message : "没有加载出来。");
      }
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, status]);

  useEffect(() => {
    api
      .adminSession()
      .then((data) => setAuthed(data.authenticated))
      .catch(() => setAuthed(false))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (authed) void load();
  }, [authed, load]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    if (!password || loggingIn) return;
    setLoggingIn(true);
    setLoginError("");
    try {
      await api.adminLogin(password);
      setAuthed(true);
      setPassword("");
    } catch (loginFailure) {
      setLoginError(loginFailure instanceof ApiError ? loginFailure.message : "登录失败，请重试。");
    } finally {
      setLoggingIn(false);
    }
  }

  async function toggleStatus(note: Note) {
    if (!note.status || busyId) return;
    setBusyId(note.id);
    const next = note.status === "hidden" ? "visible" : "hidden";
    try {
      await api.setNoteStatus(note.id, next);
      setToast(next === "hidden" ? "已藏起来，纸条墙上看不到了。" : "已放回墙上。");
      await load();
    } catch (toggleError) {
      setToast(toggleError instanceof ApiError ? toggleError.message : "操作失败。");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleComments(note: Note) {
    if (expandedNote === note.id) {
      setExpandedNote(null);
      return;
    }
    setExpandedNote(note.id);
    setComments([]);
    setCommentsError("");
    setCommentsLoading(true);
    try {
      const data = await api.adminComments(note.id);
      setComments(data.comments);
    } catch (commentError) {
      setCommentsError(
        commentError instanceof ApiError ? commentError.message : "留言没有加载出来。",
      );
    } finally {
      setCommentsLoading(false);
    }
  }

  async function toggleCommentStatus(comment: Comment) {
    if (!comment.status || commentBusy) return;
    setCommentBusy(comment.id);
    const next = comment.status === "hidden" ? "visible" : "hidden";
    try {
      await api.setCommentStatus(comment.id, next);
      setComments((current) =>
        current.map((item) => (item.id === comment.id ? { ...item, status: next } : item)),
      );
      setToast(next === "hidden" ? "这条留言已藏起来。" : "留言已放回。");
      await load();
    } catch (commentError) {
      setToast(commentError instanceof ApiError ? commentError.message : "操作失败。");
    } finally {
      setCommentBusy(null);
    }
  }

  async function logout() {
    await api.adminLogout().catch(() => undefined);
    setAuthed(false);
    setNotes([]);
  }

  async function clearSeeds() {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 5000);
      return;
    }
    setConfirmClear(false);
    try {
      const result = await api.clearSeeds();
      setToast(`已清空 ${result.removed} 张样张。`);
      await load();
    } catch (clearError) {
      setToast(clearError instanceof ApiError ? clearError.message : "清空失败。");
    }
  }

  if (checking) {
    return (
      <div className="admin-loading">
        <span className="spinner" />
        正在打开值班室…
      </div>
    );
  }

  if (!authed) {
    return (
      <main className="admin-login">
        <a className="admin-login__back" href="/">
          <Icon name="arrow-left" size={16} />
          回到纸条墙
        </a>
        <div className="admin-login__card">
          <Brand />
          <p className="eyebrow">ADMIN · 值班室</p>
          <h1>把乱写的纸条<br />藏起来。</h1>
          <p className="admin-login__intro">
            这里是管理员入口。输入部署时设置的密码，就可以查看全部纸条、隐藏违规内容。
          </p>
          <form onSubmit={login}>
            <label className="field">
              <span className="field__label">管理密码</span>
              <span className="password-field">
                <Icon name="lock" size={17} />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="输入密码"
                  autoComplete="current-password"
                  autoFocus
                />
              </span>
            </label>
            {loginError && (
              <p className="form-error" role="alert">
                <Icon name="alert" size={15} />
                {loginError}
              </p>
            )}
            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={!password || loggingIn}>
              {loggingIn ? "正在验证…" : "进入值班室"}
              {!loggingIn && <Icon name="arrow-right" size={17} />}
            </button>
          </form>
          <p className="admin-login__hint">
            {PREVIEW
              ? "界面预览模式：管理密码是 kejian-admin-2026；所有改动只保存在当前浏览器。"
              : "密码只保存在服务器的环境变量里，不会出现在页面代码中。"}
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <Brand small />
        <span className="admin-topbar__tag">值班室</span>
        <div className="admin-topbar__actions">
          <a href="/" className="btn btn--ghost btn--sm">
            <Icon name="arrow-up-right" size={15} />
            看纸条墙
          </a>
          <button type="button" className="btn btn--ghost btn--sm" onClick={logout}>
            <Icon name="logout" size={15} />
            退出
          </button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-heading">
          <div>
            <p className="eyebrow">MODERATION DESK</p>
            <h1>今天墙上怎么样？</h1>
            <p>只处理内容，不看人。被藏起来的纸条仍保留在数据库里，可以随时放回。</p>
          </div>
          {counts && counts.seeds > 0 && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={clearSeeds}>
              <Icon name="trash" size={15} />
              {confirmClear ? "再点一次，确认清空样张" : `清空 ${counts.seeds} 张样张`}
            </button>
          )}
        </div>

        <div className="admin-stats">
          <div>
            <span>全部纸条</span>
            <b>{formatNumber(counts?.total ?? 0)}</b>
          </div>
          <div>
            <span>正在墙上</span>
            <b>{formatNumber(counts?.visible ?? 0)}</b>
          </div>
          <div>
            <span>已藏起来</span>
            <b>{formatNumber(counts?.hidden ?? 0)}</b>
          </div>
          <div>
            <span>样张</span>
            <b>{formatNumber(counts?.seeds ?? 0)}</b>
          </div>
        </div>

        <div className="admin-toolbar">
          <div className="search admin-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜课程或纸条内容"
              aria-label="搜索纸条"
            />
          </div>
          <div className="sort-switch" role="group" aria-label="按状态筛选">
            {(
              [
                ["all", "全部"],
                ["visible", "在墙上"],
                ["hidden", "已藏"],
              ] as [StatusFilter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={status === value ? "is-active" : ""}
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <Icon name="alert" size={18} />
            <div>
              <b>没有加载出来</b>
              <span>{error}</span>
            </div>
            <button type="button" className="btn btn--ghost" onClick={() => void load()}>
              重试
            </button>
          </div>
        )}

        <div className="admin-table" aria-busy={loading}>
          <div className="admin-row admin-row--head">
            <span>课程 / 纸条</span>
            <span>标签</span>
            <span>验证</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          {loading && !notes.length && (
            <div className="admin-empty">
              <span className="spinner" />
              正在翻纸条…
            </div>
          )}
          {!loading && !notes.length && !error && (
            <div className="admin-empty">没有符合条件的纸条。</div>
          )}
          {notes.map((note) => (
            <Fragment key={note.id}>
              <div className={`admin-row${note.status === "hidden" ? " is-hidden" : ""}`}>
                <div className="admin-note">
                  <div className="admin-note__meta">
                    <b>{note.course}</b>
                    <span className={`college-badge college-badge--${note.college}`}>
                      {COLLEGES[note.college]?.label ?? "远景"}
                    </span>
                    {note.isSeed && <span className="seed-mark">样张</span>}
                    <time>{formatRelative(note.createdAt)}</time>
                  </div>
                  <p>{note.body}</p>
                </div>
                <div>
                  <span className={`tag tag--${TAGS[note.tag].color}`}>
                    <TagIcon tag={note.tag} />
                    {TAGS[note.tag].label}
                  </span>
                </div>
                <div className="admin-votes">
                  <span className="yes">真的 {note.yes}</span>
                  <span className="no">过时了 {note.no}</span>
                </div>
                <div>
                  <span className={`status-pill status-pill--${note.status}`}>
                    {note.status === "hidden" ? "已藏" : "在墙上"}
                  </span>
                </div>
                <div className="admin-actions">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => toggleComments(note)}
                    aria-expanded={expandedNote === note.id}
                  >
                    <Icon name="message" size={15} />
                    留言 {note.commentCount}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={busyId === note.id}
                    onClick={() => toggleStatus(note)}
                  >
                    <Icon name={note.status === "hidden" ? "eye" : "eye-off"} size={15} />
                    {note.status === "hidden" ? "放回墙上" : "藏起来"}
                  </button>
                </div>
              </div>
              {expandedNote === note.id && (
                <div className="admin-comments-panel">
                  {commentsLoading && (
                    <div className="admin-comments-state">
                      <span className="spinner" />
                      正在翻留言…
                    </div>
                  )}
                  {!commentsLoading && commentsError && (
                    <p className="admin-comments-error">{commentsError}</p>
                  )}
                  {!commentsLoading && !commentsError && comments.length === 0 && (
                    <p className="admin-comments-state">这张纸条还没有留言。</p>
                  )}
                  {comments.map((comment) => (
                    <div
                      className={`admin-comment${comment.status === "hidden" ? " is-hidden" : ""}`}
                      key={comment.id}
                    >
                      <div>
                        <div className="admin-comment__meta">
                          <b>匿名</b>
                          {comment.isSeed && <span className="seed-mark">样张</span>}
                          <time>{formatRelative(comment.createdAt)}</time>
                          <span className={`status-pill status-pill--${comment.status}`}>
                            {comment.status === "hidden" ? "已藏" : "在墙上"}
                          </span>
                        </div>
                        <p>{comment.body}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        disabled={commentBusy === comment.id}
                        onClick={() => toggleCommentStatus(comment)}
                      >
                        <Icon name={comment.status === "hidden" ? "eye" : "eye-off"} size={14} />
                        {comment.status === "hidden" ? "放回" : "藏起来"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Fragment>
          ))}
        </div>

        <p className="admin-footnote">
          规则：纸条和留言都只隐藏，不修改原文。判断标准是「是否在讨论课程」——广告、老师全名、人身攻击、泄露个人信息、与课程无关的内容，藏。
        </p>
      </main>

      {toast && (
        <div className="toast toast--ok" role="status">
          <Icon name="check" size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}
