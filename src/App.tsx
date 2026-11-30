import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "./api";
import type { College, Meta, Note, Sort, Tag, VoteValue } from "./types";
import {
  COLLEGES,
  COLLEGE_FILTERS,
  SORTS,
  TAGS,
  formatNumber,
  yesPercent,
} from "./lib";
import { NoteCard, NoteSkeleton } from "./components/NoteCard";
import { Composer } from "./components/Composer";
import { Footer, Header } from "./components/Header";
import { Icon, TagIcon } from "./components/Icons";

const PAGE_SIZE = 24;
const TAG_FILTERS: Array<Tag | "all"> = ["all", "water", "hard", "useful"];

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

interface ToastState {
  id: number;
  message: string;
  tone: "ok" | "error";
}

function RuleBanner() {
  return (
    <div className="rule-banner" role="note">
      <div className="rule-banner__inner">
        <span className="rule-banner__icon">
          <Icon name="shield" size={17} />
        </span>
        <p>
          <b>社区约定</b>
          只讨论课程与教学安排。请勿写出授课老师全名；严禁人身攻击、侮辱、造谣和未经证实的指控。
        </p>
      </div>
    </div>
  );
}

export function WallPage() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<Tag | "all">("all");
  const [college, setCollege] = useState<College | "all">("all");
  const [sort, setSort] = useState<Sort>("new");
  const [loading, setLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const debouncedQuery = useDebounced(query, 260);
  const requestSeq = useRef(0);

  const showToast = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchMeta = useCallback(async () => {
    try {
      const data = await api.meta();
      setMeta(data);
    } catch {
      // The wall still works if the stats strip fails.
    }
  }, []);

  useEffect(() => {
    void fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError("");
    api
      .notes({ q: debouncedQuery, tag, college, sort, limit: PAGE_SIZE, offset: 0 })
      .then((data) => {
        if (seq !== requestSeq.current) return;
        setNotes(data.notes);
        setTotal(data.total);
        setHasMore(data.hasMore);
      })
      .catch((fetchError) => {
        if (seq !== requestSeq.current) return;
        setError(
          fetchError instanceof ApiError
            ? fetchError.message
            : "纸条墙暂时没有连上，稍后再试。",
        );
      })
      .finally(() => {
        if (seq === requestSeq.current) setLoading(false);
      });
  }, [debouncedQuery, tag, college, sort, refreshKey]);

  const featured = useMemo(() => {
    if (!notes.length) return null;
    return [...notes].sort((a, b) => b.yes + b.no - (a.yes + a.no))[0];
  }, [notes]);

  async function loadMore() {
    if (!hasMore || moreLoading) return;
    setMoreLoading(true);
    try {
      const data = await api.notes({
        q: debouncedQuery,
        tag,
        college,
        sort,
        limit: PAGE_SIZE,
        offset: notes.length,
      });
      setNotes((current) => [...current, ...data.notes]);
      setTotal(data.total);
      setHasMore(data.hasMore);
    } catch (loadError) {
      showToast(
        loadError instanceof ApiError ? loadError.message : "没加载出来，再试一次。",
        "error",
      );
    } finally {
      setMoreLoading(false);
    }
  }

  async function vote(note: Note, value: VoteValue) {
    if (note.myVote) {
      showToast("一张纸条只能投一次，你已经投过啦。", "error");
      return;
    }
    setVotingId(note.id);
    try {
      const result = await api.vote(note.id, value);
      if (result.note) {
        setNotes((current) =>
          current.map((item) => (item.id === result.note.id ? result.note : item)),
        );
      }
      setMeta((current) =>
        current ? { ...current, votes: current.votes + 1 } : current,
      );
      showToast(value === "yes" ? "记下了：这是真的。" : "记下了：可能已经过时。");
    } catch (voteError) {
      if (voteError instanceof ApiError && voteError.code === "already_voted") {
        const updated = voteError.payload.note as Note | null;
        if (updated) {
          setNotes((current) =>
            current.map((item) => (item.id === updated.id ? updated : item)),
          );
        }
        showToast("一张纸条只能投一次，你已经投过啦。", "error");
      } else {
        showToast(
          voteError instanceof ApiError ? voteError.message : "投票没成功，再试一次。",
          "error",
        );
      }
    } finally {
      setVotingId(null);
    }
  }

  function onCreated(note: Note) {
    setComposerOpen(false);
    setQuery("");
    setTag("all");
    setCollege(note.college);
    setSort("new");
    setHighlightId(note.id);
    setRefreshKey((key) => key + 1);
    setMeta((current) =>
      current ? { ...current, notes: current.notes + 1, seedNotes: current.seedNotes } : current,
    );
    showToast("纸条已贴上墙，等大家来验证。");
    window.setTimeout(() => {
      document.getElementById("wall")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    window.setTimeout(() => setHighlightId(null), 4200);
    void fetchMeta();
  }

  function searchFor(course: string) {
    setQuery(course);
    setTag("all");
    setCollege("all");
    document.getElementById("wall")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const hasFilters =
    Boolean(debouncedQuery) || tag !== "all" || college !== "all" || sort !== "new";
  const stats = meta ?? {
    notes: 0,
    courses: 0,
    votes: 0,
    seedNotes: 0,
    collegeCounts: { all: 0, yuanjing: 0, dayuan: 0 },
    topCourses: [],
  };

  return (
    <>
      <Header
        onCompose={() => setComposerOpen(true)}
        meta={meta ? `${formatNumber(meta.notes)} 张纸条` : "正在数纸条"}
      />
      <RuleBanner />

      <main>
        <section className="hero">
          <div className="hero__grid">
            <div className="hero__copy">
              <p className="eyebrow">
                <span className="live-dot" />
                选课周 · 匿名经验墙
              </p>
              <h1>
                选课之前，
                <br />
                先听听<span className="marker">上过的人</span>
                <br />
                怎么说。
              </h1>
              <p className="hero__lede">
                不写老师姓名，不留姓名学号。
                <br />
                只留课程和一句真话，让下一个人少踩一个坑。
              </p>

              <form
                className="search"
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  document.getElementById("wall")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <Icon name="search" size={20} />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="搜课程，比如「电影鉴赏」"
                  aria-label="搜索课程"
                />
                {query ? (
                  <button type="button" className="search__clear" onClick={() => setQuery("")} aria-label="清空搜索">
                    <Icon name="close" size={16} />
                  </button>
                ) : (
                  <span className="search__hint">按课程名搜</span>
                )}
              </form>

              <div className="hot-courses" aria-label="热门课程">
                <span>大家在聊</span>
                {(stats.topCourses.length ? stats.topCourses : [{ course: "电影鉴赏", count: 0 }])
                  .slice(0, 5)
                  .map((item) => (
                    <button key={item.course} type="button" onClick={() => searchFor(item.course)}>
                      {item.course}
                    </button>
                  ))}
              </div>

              <div className="hero__cta">
                <button type="button" className="btn btn--primary btn--lg" onClick={() => setComposerOpen(true)}>
                  <Icon name="plus" size={18} />
                  写一张纸条
                </button>
                <a className="text-link" href="#wall">
                  先逛逛纸条墙
                  <Icon name="arrow-right" size={16} />
                </a>
              </div>

              <dl className="stat-strip">
                <div>
                  <dt>纸条</dt>
                  <dd>{formatNumber(stats.notes)}</dd>
                </div>
                <div>
                  <dt>课程</dt>
                  <dd>{formatNumber(stats.courses)}</dd>
                </div>
                <div>
                  <dt>次验证</dt>
                  <dd>{formatNumber(stats.votes)}</dd>
                </div>
              </dl>
            </div>

            <div className="hero__visual" aria-label="此刻被验证最多的一张纸条">
              <div className="hero-card hero-card--back" aria-hidden="true">
                <span>今天踩的坑，</span>
                <span>明天别人的路。</span>
              </div>
              <div className="hero-card hero-card--front">
                <span className="paper-clip" aria-hidden="true" />
                <div className="hero-card__top">
                  <span className="live-label">
                    <span className="live-dot" />
                    此刻被验证最多
                  </span>
                  <span className="hero-card__index">NO. 01</span>
                </div>
                {featured ? (
                  <>
                    <div className="hero-card__badges">
                      <span className={`tag tag--${TAGS[featured.tag].color}`}>
                        <TagIcon tag={featured.tag} />
                        {TAGS[featured.tag].label}
                      </span>
                      <span className={`college-badge college-badge--${featured.college}`}>
                        {COLLEGES[featured.college]?.label ?? "远景"}
                      </span>
                    </div>
                    <h2>{featured.course}</h2>
                    <p>“{featured.body}”</p>
                    <div className="hero-card__proof">
                      <b>{yesPercent(featured) ?? 0}%</b>
                      <span>
                        觉得是真的
                        <br />
                        {featured.yes + featured.no} 人验证
                      </span>
                      <span className="hero-card__stamp" aria-hidden="true">
                        真的
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="hero-card__empty">
                    <h2>第一张纸条，</h2>
                    <p>等你来贴。</p>
                  </div>
                )}
              </div>
              <span className="hero-note" aria-hidden="true">
                匿名
                <br />
                真话
              </span>
            </div>
          </div>
        </section>

        <section className="wall" id="wall" aria-labelledby="wall-title">
          <div className="wall__head">
            <div>
              <p className="eyebrow">THE WALL · 实时更新</p>
              <h2 id="wall-title">正在被验证的纸条</h2>
              <p className="wall__sub">
                内容来自同学匿名投稿。觉得准就投「真的」，觉得情况变了就投「过时了」。
              </p>
            </div>
            <div className="wall__count">
              <span className="live-dot" />
              {loading && !notes.length ? "正在贴上墙…" : `${formatNumber(total)} 张纸条在上墙`}
            </div>
          </div>

          <div className="college-tabs" role="group" aria-label="按学院体系筛选">
            {COLLEGE_FILTERS.map((value) => {
              const active = college === value;
              const label = value === "all" ? "全部体系" : COLLEGES[value].label;
              const count =
                value === "all" ? stats.collegeCounts.all : stats.collegeCounts[value];
              return (
                <button
                  key={value}
                  type="button"
                  className={`college-tab${active ? " is-active" : ""}${
                    value !== "all" ? ` college-tab--${value}` : ""
                  }`}
                  aria-pressed={active}
                  onClick={() => setCollege(value)}
                >
                  <span>{label}</span>
                  <b>{formatNumber(count)}</b>
                </button>
              );
            })}
          </div>

          <div className="toolbar">
            <div className="tag-filters" role="group" aria-label="按标签筛选">
              {TAG_FILTERS.map((value) => {
                const active = tag === value;
                const label = value === "all" ? "全部" : TAGS[value].label;
                return (
                  <button
                    key={value}
                    type="button"
                    className={`filter-chip${active ? " is-active" : ""}${
                      value !== "all" ? ` filter-chip--${TAGS[value].color}` : ""
                    }`}
                    aria-pressed={active}
                    onClick={() => setTag(value)}
                  >
                    {value !== "all" && <TagIcon tag={value} />}
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="sort-switch" role="group" aria-label="排序方式">
              {SORTS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={sort === option.value ? "is-active" : ""}
                  aria-pressed={sort === option.value}
                  onClick={() => setSort(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <Icon name="alert" size={19} />
              <div>
                <b>纸条墙掉线了</b>
                <span>{error}</span>
              </div>
              <button type="button" className="btn btn--ghost" onClick={() => setRefreshKey((key) => key + 1)}>
                <Icon name="refresh" size={16} />
                重试
              </button>
            </div>
          )}

          <div className={`note-grid${loading && notes.length ? " is-refreshing" : ""}`}>
            {loading && !notes.length
              ? Array.from({ length: 6 }).map((_, index) => <NoteSkeleton key={index} index={index} />)
              : notes.map((note, index) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    index={index}
                    busy={votingId === note.id}
                    highlighted={highlightId === note.id}
                    onVote={vote}
                    onAlreadyVoted={() => showToast("一张纸条只能投一次，你已经投过啦。", "error")}
                  />
                ))}

            {!loading && !error && notes.length > 0 && (
              <button type="button" className="compose-card" onClick={() => setComposerOpen(true)}>
                <span className="compose-card__plus">
                  <Icon name="plus" size={22} />
                </span>
                <b>这门课没人写？</b>
                <span>贴第一张，帮下一个人避个坑。</span>
                <em>写一张纸条 →</em>
              </button>
            )}
          </div>

          {!loading && !notes.length && !error && (
            <div className="empty-wall">
              <div className="empty-wall__mark">?</div>
              <h3>{hasFilters ? "没搜到对应的纸条" : "墙上还空着"}</h3>
              <p>
                {hasFilters
                  ? `换个关键词，或者成为第一个写「${query || "这门课"}」的人。`
                  : "第一张纸条会留给下一个人一盏灯。"}
              </p>
              <div className="empty-wall__actions">
                {hasFilters && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setQuery("");
                      setTag("all");
                      setCollege("all");
                      setSort("new");
                    }}
                  >
                    清空筛选
                  </button>
                )}
                <button type="button" className="btn btn--primary" onClick={() => setComposerOpen(true)}>
                  写一张纸条
                </button>
              </div>
            </div>
          )}

          {hasMore && !loading && (
            <div className="load-more">
              <button type="button" className="btn btn--ghost btn--lg" onClick={loadMore} disabled={moreLoading}>
                {moreLoading ? "正在翻墙…" : "再看一些纸条"}
                {!moreLoading && <Icon name="arrow-right" size={17} />}
              </button>
            </div>
          )}
        </section>

        <section className="mini-manifesto">
          <div>
            <p className="eyebrow">WHY THIS WALL</p>
            <h2>
              选课信息差，
              <br />
              不该只靠群聊里的
              <br />
              <span>“听说”。</span>
            </h2>
          </div>
          <div className="mini-manifesto__body">
            <p>
              一门课到底水不水、作业多不多、期末给分怎么样，最有用的信息往往只在上一届同学的嘴里。
              但它们散落在群聊、私信和饭桌上，下一届又得重新问一遍。
            </p>
            <p>
              这里把那些一句话经验留下来，再用「真的 / 过时了」让时间筛一遍。
              不排名老师，不鼓励攻击，只记录上过课的人愿意告诉下一届的事。
            </p>
            <a className="text-link" href="/about">
              看看这个项目怎么做出来的
              <Icon name="arrow-up-right" size={16} />
            </a>
          </div>
        </section>
      </main>

      <Footer />

      <Composer open={composerOpen} meta={meta} onClose={() => setComposerOpen(false)} onCreated={onCreated} />

      {toast && (
        <div className={`toast toast--${toast.tone}`} role="status" aria-live="polite">
          <Icon name={toast.tone === "ok" ? "check" : "alert"} size={17} />
          {toast.message}
        </div>
      )}
    </>
  );
}
