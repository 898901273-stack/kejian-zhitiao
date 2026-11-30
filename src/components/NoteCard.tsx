import { useState } from "react";
import { api, ApiError } from "../api";
import type { Comment, Note, VoteValue } from "../types";
import { COLLEGES, TAGS, charCount, formatRelative, tiltFor, yesPercent } from "../lib";
import { Icon, TagIcon } from "./Icons";

interface Props {
  note: Note;
  index: number;
  busy: boolean;
  highlighted: boolean;
  onVote: (note: Note, value: VoteValue) => void;
  onAlreadyVoted: () => void;
}

export function NoteCard({ note, index, busy, highlighted, onVote, onAlreadyVoted }: Props) {
  const tag = TAGS[note.tag];
  const college = COLLEGES[note.college] ?? COLLEGES.yuanjing;
  const percent = yesPercent(note);
  const total = note.yes + note.no;
  const voted = Boolean(note.myVote);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState("");
  const [commentCount, setCommentCount] = useState(note.commentCount ?? 0);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);

  function vote(value: VoteValue) {
    if (voted) {
      onAlreadyVoted();
      return;
    }
    onVote(note, value);
  }

  async function toggleComments() {
    if (commentsOpen) {
      setCommentsOpen(false);
      return;
    }
    setCommentsOpen(true);
    if (commentsLoaded || commentsLoading) return;
    setCommentsLoading(true);
    setCommentsError("");
    try {
      const data = await api.comments(note.id);
      setComments(data.comments);
      setCommentsLoaded(true);
      setCommentCount(data.comments.length);
    } catch (error) {
      setCommentsError(
        error instanceof ApiError ? error.message : "留言没有加载出来，稍后再试。",
      );
    } finally {
      setCommentsLoading(false);
    }
  }

  async function submitComment(event: React.FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (charCount(body) < 2 || posting) return;
    setPosting(true);
    setCommentsError("");
    try {
      const result = await api.createComment(note.id, body);
      if (result.comment) {
        setComments((current) => [...current, result.comment]);
        setCommentCount((count) => count + 1);
        setDraft("");
      }
    } catch (error) {
      setCommentsError(
        error instanceof ApiError ? error.message : "留言没有发出去，稍后再试。",
      );
    } finally {
      setPosting(false);
    }
  }

  return (
    <article
      className={`note-card note-card--${tag.color}${highlighted ? " is-highlighted" : ""}`}
      style={
        {
          "--tilt": tiltFor(note.id),
          "--delay": `${Math.min(index, 8) * 45}ms`,
        } as React.CSSProperties
      }
      aria-label={`${note.course}的纸条`}
    >
      <div className="note-card__top">
        <div className="note-card__badges">
          <span className={`tag tag--${tag.color}`}>
            <TagIcon tag={note.tag} />
            {tag.label}
          </span>
          <span className={`college-badge college-badge--${note.college}`}>
            {college.label}
          </span>
        </div>
        <div className="note-card__meta">
          {note.isSeed && <span className="seed-mark">样张</span>}
          <time dateTime={note.createdAt}>{formatRelative(note.createdAt)}</time>
        </div>
      </div>

      <h3 className="note-card__course">{note.course}</h3>
      <p className="note-card__body">{note.body}</p>

      <div className="note-card__proof">
        {percent === null ? (
          <span>还没人验证，等你第一票</span>
        ) : (
          <>
            <span className="proof-bar" aria-hidden="true">
              <i style={{ width: `${percent}%` }} />
            </span>
            <span>
              <strong>{percent}%</strong> 觉得是真的 · {total} 人验证
            </span>
          </>
        )}
      </div>

      <div className="vote-row">
        <button
          type="button"
          className={`vote-btn vote-btn--yes${note.myVote === "yes" ? " is-chosen" : ""}`}
          aria-pressed={note.myVote === "yes"}
          disabled={busy || voted}
          onClick={() => vote("yes")}
          title={voted ? "一张纸条只能投一次" : "我上过，确实是这样"}
        >
          <Icon name="check" size={16} />
          <span>真的</span>
          <b>{note.yes}</b>
        </button>
        <button
          type="button"
          className={`vote-btn vote-btn--no${note.myVote === "no" ? " is-chosen" : ""}`}
          aria-pressed={note.myVote === "no"}
          disabled={busy || voted}
          onClick={() => vote("no")}
          title={voted ? "一张纸条只能投一次" : "情况变了，或者已经不准了"}
        >
          <Icon name="clock" size={16} />
          <span>过时了</span>
          <b>{note.no}</b>
        </button>
      </div>
      {note.myVote && (
        <p className="voted-note">
          <Icon name="check" size={13} />
          你投了「{note.myVote === "yes" ? "真的" : "过时了"}」，已记录
        </p>
      )}

      <button
        type="button"
        className={`comment-toggle${commentsOpen ? " is-open" : ""}`}
        onClick={toggleComments}
        aria-expanded={commentsOpen}
      >
        <Icon name="message" size={15} />
        {commentCount > 0 ? `${commentCount} 条留言` : "留言 / 问问"}
        <span>{commentsOpen ? "收起" : commentCount > 0 ? "查看" : ""}</span>
      </button>

      {commentsOpen && (
        <div className="comments">
          {commentsLoading && (
            <div className="comments__state">
              <span className="spinner" />
              正在翻留言…
            </div>
          )}

          {!commentsLoading && comments.length === 0 && (
            <p className="comments__empty">还没有人留言，做第一个提问的人。</p>
          )}

          {comments.map((comment) => (
            <div className="comment" key={comment.id}>
              <span className="comment__avatar" aria-hidden="true">
                匿
              </span>
              <div className="comment__body">
                <div className="comment__meta">
                  <b>匿名同学</b>
                  {comment.isSeed && <span className="seed-mark">样张</span>}
                  <time dateTime={comment.createdAt}>{formatRelative(comment.createdAt)}</time>
                </div>
                <p>{comment.body}</p>
              </div>
            </div>
          ))}

          {commentsError && (
            <p className="comment__error" role="alert">
              <Icon name="alert" size={14} />
              {commentsError}
            </p>
          )}

          <form className="comment-form" onSubmit={submitComment}>
            <label>
              <span className="sr-only">留言内容</span>
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="问一句，比如：这门课点名吗？不要写老师全名。"
                rows={2}
                maxLength={100}
              />
            </label>
            <div className="comment-form__foot">
              <span>
                <Icon name="shield" size={12} />
                不写老师全名，不人身攻击
              </span>
              <div>
                <small>{charCount(draft)}/100</small>
                <button
                  type="submit"
                  className="btn btn--ink btn--sm"
                  disabled={charCount(draft) < 2 || posting}
                >
                  {posting ? "发送中…" : "留下问题"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </article>
  );
}

export function NoteSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div
      className="note-card note-card--skeleton"
      style={{ "--delay": `${index * 60}ms` } as React.CSSProperties}
    >
      <div className="skeleton-line skeleton-line--short" />
      <div className="skeleton-line skeleton-line--title" />
      <div className="skeleton-line" />
      <div className="skeleton-line skeleton-line--mid" />
      <div className="skeleton-line skeleton-line--footer" />
    </div>
  );
}
