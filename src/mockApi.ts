import { ApiError } from "./errors";
import type { AdminCounts, College, Comment, Meta, Note, NotesResponse, Tag } from "./types";

const STORE_KEY = "kejian-zhitiao-preview-v2";
const ADMIN_PASSWORD = "kejian-admin-2026";

interface PreviewState {
  notes: Note[];
  votes: Record<string, "yes" | "no">;
  comments: Record<string, Comment[]>;
  admin: boolean;
}

const seedRows: Array<[string, string, Tag, number, number, number]> = [
  ["高等数学（上）", "作业每周一次，考前把历年卷刷两遍，85 不难，但别翘习题课。", "hard", 31, 4, 1],
  ["电影鉴赏", "每周看一部片，期末交一篇 800 字影评，不点名，真的适合水学分。", "water", 47, 6, 2],
  ["数据结构", "代码量比想象大，但把项目认真写完，面试时真的能救命。", "useful", 38, 2, 3],
  ["大学物理", "平时分给得大方，期末半开卷，公式抄全就能过，但课是真的硬。", "hard", 22, 9, 5],
  ["社会心理学", "老师讲的案例比教材好看，期末开卷，建议坐前排。", "useful", 19, 3, 7],
  ["线性代数", "听懂和会做题是两回事，习题课一定去，不然期末现场学会。", "hard", 28, 5, 9],
  ["中国现代文学", "每周读一篇小说，讨论课要发言，想混过去不太行，但读到好东西。", "useful", 16, 2, 11],
  ["经济学原理", "没有点名，作业是两次小论文，给分中规中矩，适合作通识。", "water", 12, 7, 14],
  ["操作系统", "实验四个，最后一个 shell 很难但助教很给力，认真做能学到东西。", "hard", 24, 1, 18],
  ["英语视听说", "每节课都要开口，社恐慎选；但期末是小组展示，给分不低。", "hard", 11, 13, 21],
  ["设计基础", "作业量看老师，但展评时能听到很多真话，作品集能直接用。", "useful", 21, 2, 26],
  ["马克思主义基本原理", "背就完事，重点在最后一节课，开卷但题量不小。", "water", 33, 11, 30],
  ["Python 程序设计", "零基础友好，期末做一个小项目，代码可以现学，但别拖到最后一周。", "useful", 42, 4, 38],
  ["概率论与数理统计", "前半学期轻松，后半学期突然上强度，别在前八周摸鱼。", "hard", 26, 3, 50],
  ["电影声音设计", "小众但有意思，作业是给片段重新做声音，设备借得到。", "useful", 9, 0, 58],
  ["体育（羽毛球）", "点名严，但运动量不大，期末对打合格就行。", "water", 14, 6, 70],
  ["西方哲学史", "阅读量很大，讨论课会点名，喜欢的人很上头，不喜欢的很痛苦。", "hard", 17, 12, 82],
  ["创新创业基础", "小组作业占大头，队友比课程重要，选课前先组队。", "water", 20, 15, 96],
];

function seedNotes(): Note[] {
  const now = Date.now();
  return seedRows.map(([course, body, tag, yes, no, hours], index) => ({
    id: `seed-${String(index + 1).padStart(2, "0")}`,
    course,
    body,
    tag,
    college: index >= 12 ? "dayuan" : "yuanjing",
    isSeed: true,
    createdAt: new Date(now - hours * 60 * 60 * 1000).toISOString(),
    yes,
    no,
    commentCount: 0,
    myVote: null,
  }));
}

function seedComments(): Record<string, Comment[]> {
  const now = Date.now();
  return {
    "seed-01": [
      {
        id: "preview-c-01",
        body: "习题课不去会扣平时分吗？",
        isSeed: true,
        createdAt: new Date(now - 40 * 60 * 1000).toISOString(),
      },
    ],
    "seed-02": [
      {
        id: "preview-c-02",
        body: "期末影评有字数下限吗？",
        isSeed: true,
        createdAt: new Date(now - 60 * 60 * 1000).toISOString(),
      },
    ],
    "seed-06": [
      {
        id: "preview-c-03",
        body: "线性代数是半开卷还是闭卷？",
        isSeed: true,
        createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      },
    ],
  };
}

function load(): PreviewState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw) as PreviewState;
  } catch {
    // fall through to seed
  }
  return { notes: seedNotes(), votes: {}, comments: seedComments(), admin: false };
}

let state = load();

function getState(): PreviewState {
  return state;
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Preview still works in memory if storage is unavailable.
  }
}

function delay(ms = 120) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withVotes(note: Note): Note {
  return { ...note, myVote: state.votes[note.id] ?? null };
}

function visibleNotes(): Note[] {
  return state.notes.filter((note) => note.status !== "hidden");
}

function applyFilters(notes: Note[], q: string, tag: string, college: string): Note[] {
  let result = notes;
  if (q) {
    const needle = q.toLowerCase();
    result = result.filter(
      (note) =>
        note.course.toLowerCase().includes(needle) || note.body.toLowerCase().includes(needle),
    );
  }
  if (tag === "water" || tag === "hard" || tag === "useful") {
    result = result.filter((note) => note.tag === tag);
  }
  if (college === "yuanjing" || college === "dayuan") {
    result = result.filter((note) => note.college === college);
  }
  return result;
}

function sortNotes(notes: Note[], sort: string): Note[] {
  const copy = [...notes];
  if (sort === "verified") return copy.sort((a, b) => b.yes + b.no - (a.yes + a.no));
  if (sort === "contested") {
    return copy.sort((a, b) => {
      const score = (note: Note) =>
        (Math.min(note.yes, note.no) / (note.yes + note.no + 1)) * 100;
      return score(b) - score(a) || b.yes + b.no - (a.yes + a.no);
    });
  }
  return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function meta(): Meta {
  const notes = visibleNotes();
  const courses = new Set(notes.map((note) => note.course.toLowerCase()));
  const votes = notes.reduce((sum, note) => sum + note.yes + note.no, 0);
  const counts = new Map<string, number>();
  for (const note of notes) counts.set(note.course, (counts.get(note.course) ?? 0) + 1);
  return {
    notes: notes.length,
    courses: courses.size,
    votes,
    seedNotes: notes.filter((note) => note.isSeed).length,
    collegeCounts: {
      all: notes.length,
      yuanjing: notes.filter((note) => note.college === "yuanjing").length,
      dayuan: notes.filter((note) => note.college === "dayuan").length,
    },
    topCourses: [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([course, count]) => ({ course, count })),
  };
}

export const mockApi = {
  async meta() {
    await delay();
    return meta();
  },

  async notes(params: {
    q?: string;
    tag?: string;
    college?: string;
    sort?: string;
    limit?: number;
    offset?: number;
  }): Promise<NotesResponse> {
    await delay();
    const filtered = sortNotes(
      applyFilters(
        visibleNotes(),
        params.q ?? "",
        params.tag ?? "all",
        params.college ?? "all",
      ),
      params.sort ?? "new",
    );
    const limit = Math.min(params.limit ?? 24, 60);
    const offset = params.offset ?? 0;
    const page = filtered.slice(offset, offset + limit).map(withVotes);
    return {
      notes: page,
      total: filtered.length,
      hasMore: offset + page.length < filtered.length,
      limit,
      offset,
    };
  },

  async createNote(payload: {
    course: string;
    body: string;
    tag: string;
    college: string;
  }) {
    await delay(220);
    const course = payload.course.trim();
    const body = payload.body.trim();
    if ([...course].length < 2) throw new ApiError("课程名太短了。", "bad_course", 400);
    if ([...body].length < 4) throw new ApiError("一句话太短了。", "bad_body", 400);
    if (!["water", "hard", "useful"].includes(payload.tag)) {
      throw new ApiError("请选择一个标签。", "bad_tag", 400);
    }
    if (payload.college !== "yuanjing" && payload.college !== "dayuan") {
      throw new ApiError("请选择远景还是大院。", "bad_college", 400);
    }
    const note: Note = {
      id: `preview-${Date.now()}`,
      course,
      body,
      tag: payload.tag as Tag,
      college: payload.college as College,
      isSeed: false,
      createdAt: new Date().toISOString(),
      yes: 0,
      no: 0,
      commentCount: 0,
      myVote: null,
      status: "visible",
    };
    getState().comments[note.id] = [];
    state.notes.push(note);
    save();
    return { note };
  },

  async vote(id: string, value: "yes" | "no") {
    await delay(180);
    const note = state.notes.find((item) => item.id === id);
    if (!note) throw new ApiError("这张纸条不在墙上了。", "not_found", 404);
    if (state.votes[id]) {
      throw new ApiError("一张纸条只能投一次，你已经投过啦。", "already_voted", 409, {
        note: withVotes(note),
      });
    }
    state.votes[id] = value;
    if (value === "yes") note.yes += 1;
    else note.no += 1;
    save();
    return { note: withVotes(note) };
  },

  async comments(noteId: string) {
    await delay(100);
    const comments = (getState().comments[noteId] ?? []).filter(
      (comment) => (comment.status ?? "visible") === "visible",
    );
    return { comments };
  },

  async createComment(noteId: string, body: string) {
    await delay(160);
    const text = body.trim();
    if ([...text].length < 2) throw new ApiError("留言太短了。", "bad_comment", 400);
    const comment: Comment = {
      id: `preview-c-${Date.now()}`,
      body: text,
      isSeed: false,
      createdAt: new Date().toISOString(),
      status: "visible",
    };
    getState().comments[noteId] = [...(getState().comments[noteId] ?? []), comment];
    save();
    return { comment };
  },

  async adminSession() {
    await delay(60);
    return { authenticated: state.admin };
  },

  async adminLogin(password: string) {
    await delay(220);
    if (password !== ADMIN_PASSWORD) {
      throw new ApiError("密码不对。", "wrong_password", 401);
    }
    state.admin = true;
    save();
    return { ok: true };
  },

  async adminLogout() {
    state.admin = false;
    save();
    return { ok: true };
  },

  async adminNotes(params: { q?: string; status?: string }) {
    await delay();
    const q = params.q ?? "";
    let notes = state.notes;
    if (q) {
      const needle = q.toLowerCase();
      notes = notes.filter(
        (note) =>
          note.course.toLowerCase().includes(needle) || note.body.toLowerCase().includes(needle),
      );
    }
    if (params.status === "visible" || params.status === "hidden") {
      notes = notes.filter((note) => (note.status ?? "visible") === params.status);
    }
    const counts: AdminCounts = {
      total: state.notes.length,
      visible: state.notes.filter((note) => (note.status ?? "visible") === "visible").length,
      hidden: state.notes.filter((note) => note.status === "hidden").length,
      seeds: state.notes.filter((note) => note.isSeed).length,
    };
    return {
      notes: [...notes]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((note) => ({ ...withVotes(note), status: note.status ?? "visible" })),
      counts,
    };
  },

  async adminComments(noteId: string) {
    await delay(100);
    return { comments: getState().comments[noteId] ?? [] };
  },

  async setCommentStatus(id: string, status: "visible" | "hidden") {
    await delay(120);
    const comments = Object.values(getState().comments).flat();
    const comment = comments.find((item) => item.id === id);
    if (!comment) throw new ApiError("没有找到这条留言。", "not_found", 404);
    comment.status = status;
    save();
    return { ok: true, status };
  },

  async setNoteStatus(id: string, status: "visible" | "hidden") {
    await delay(160);
    const note = state.notes.find((item) => item.id === id);
    if (!note) throw new ApiError("没有找到这张纸条。", "not_found", 404);
    note.status = status;
    save();
    return { ok: true, status };
  },

  async clearSeeds() {
    await delay(220);
    const removed = state.notes.filter((note) => note.isSeed).length;
    state.notes = state.notes.filter((note) => !note.isSeed);
    save();
    return { ok: true, removed };
  },
};

export const PREVIEW_ADMIN_PASSWORD = ADMIN_PASSWORD;
