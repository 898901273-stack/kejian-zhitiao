import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "../api";
import type { Meta, Note, Tag } from "../types";
import { COLLEGES, TAGS, charCount } from "../lib";
import type { College } from "../types";
import { Icon, TagIcon } from "./Icons";

interface Props {
  open: boolean;
  meta: Meta | null;
  onClose: () => void;
  onCreated: (note: Note) => void;
}

const TAG_ORDER: Tag[] = ["water", "hard", "useful"];

export function Composer({ open, meta, onClose, onCreated }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const courseRef = useRef<HTMLInputElement>(null);
  const [course, setCourse] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState<Tag>("water");
  const [college, setCollege] = useState<College | "">("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      window.setTimeout(() => courseRef.current?.focus(), 80);
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  const courseLength = charCount(course);
  const bodyLength = charCount(body);
  const valid =
    courseLength >= 2 &&
    courseLength <= 30 &&
    bodyLength >= 4 &&
    bodyLength <= 70 &&
    Boolean(college);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setError("");
    try {
      const result = await api.createNote({ course, body, tag, college, website });
      if (result.note) {
        onCreated(result.note);
        setCourse("");
        setBody("");
        setTag("water");
        setCollege("");
        setWebsite("");
      }
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : "没有贴上去，检查一下网络再试。",
      );
    } finally {
      setSaving(false);
    }
  }

  function handleBackdrop(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="composer"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdrop}
      aria-labelledby="composer-title"
    >
      <div className="composer__sheet">
        <div className="composer__head">
          <div>
            <p className="eyebrow">匿名投喂 · 不记名</p>
            <h2 id="composer-title">贴一张纸条</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <Icon name="close" size={20} />
          </button>
        </div>

        <p className="composer__intro">
          只写课程和一句真话。不写老师全名，不写人身攻击，不留姓名学号。
        </p>

        <div className="composer__rule">
          <Icon name="shield" size={15} />
          <span>先看约定：只讨论课程与教学安排；请勿写出授课老师全名，严禁侮辱、造谣和未经证实的指控。</span>
        </div>

        <form onSubmit={submit}>
          <fieldset className="college-picker">
            <legend className="field__label">
              属于哪个体系？<em>必选</em>
            </legend>
            <div className="college-picker__options">
              {(["yuanjing", "dayuan"] as College[]).map((value) => (
                <label
                  key={value}
                  className={`college-option college-option--${value}${college === value ? " is-active" : ""}`}
                >
                  <input
                    type="radio"
                    name="college"
                    value={value}
                    checked={college === value}
                    onChange={() => setCollege(value)}
                  />
                  <span className="college-option__mark">{COLLEGES[value].label}</span>
                  <span>
                    <b>{COLLEGES[value].full}</b>
                    <small>{COLLEGES[value].description}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="field">
            <span className="field__label">
              哪门课？<em>必填</em>
            </span>
            <input
              ref={courseRef}
              type="text"
              value={course}
              onChange={(event) => setCourse(event.target.value)}
              placeholder="例如：电影鉴赏"
              maxLength={30}
              autoComplete="off"
              list="course-suggestions"
              required
            />
            <span className="field__hint">写课程名就好，不用写老师名字</span>
          </label>

          <datalist id="course-suggestions">
            {(meta?.topCourses ?? []).map((item) => (
              <option key={item.course} value={item.course} />
            ))}
          </datalist>

          <label className="field">
            <span className="field__label">
              一句话说清楚<em>必填</em>
            </span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="给分、作业、点名、考试……挑最想告诉下一个人那一点。"
              rows={3}
              maxLength={70}
              required
            />
            <span className={`field__hint${bodyLength > 70 ? " is-over" : ""}`}>
              <span>一句话就够，别写成小作文</span>
              <span>{bodyLength}/70</span>
            </span>
          </label>

          <fieldset className="tag-picker">
            <legend className="field__label">
              给它贴个标签<em>三选一</em>
            </legend>
            <div className="tag-picker__options">
              {TAG_ORDER.map((value) => {
                const item = TAGS[value];
                return (
                  <label
                    key={value}
                    className={`tag-option tag-option--${item.color}${tag === value ? " is-active" : ""}`}
                  >
                    <input
                      type="radio"
                      name="tag"
                      value={value}
                      checked={tag === value}
                      onChange={() => setTag(value)}
                    />
                    <span className="tag-option__icon">
                      <TagIcon tag={value} size={18} />
                    </span>
                    <span>
                      <b>{item.label}</b>
                      <small>{item.description}</small>
                    </span>
                    <span className="tag-option__dot" aria-hidden="true" />
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="honeypot" aria-hidden="true">
            <label>
              网站
              <input
                type="text"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </label>
          </div>

          {error && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={15} />
              {error}
            </p>
          )}

          <div className="composer__foot">
            <p className="privacy-line">
              <Icon name="shield" size={14} />
              只记录匿名浏览器标识，用来防重复投票
            </p>
            <button type="submit" className="btn btn--primary btn--lg" disabled={!valid || saving}>
              {saving ? "正在贴…" : "贴到墙上"}
              {!saving && <Icon name="arrow-right" size={17} />}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
