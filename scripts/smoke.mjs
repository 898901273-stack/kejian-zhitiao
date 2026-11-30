const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8787";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "kejian-admin-2026";
const suffix = Date.now().toString(36).slice(-5);
const course = `冒烟测试课程-${suffix}`;

let passed = 0;
let failed = 0;

function ok(condition, label, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${label}`);
  } else {
    failed += 1;
    console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

class Client {
  cookies = new Map();

  async request(path, options = {}) {
    const headers = { ...(options.headers ?? {}) };
    if (options.body) headers["Content-Type"] = "application/json";
    if (this.cookies.size) {
      headers.Cookie = [...this.cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
    }
    const response = await fetch(`${BASE}${path}`, { ...options, headers });
    const setCookies = response.headers.getSetCookie?.() ?? [];
    for (const raw of setCookies) {
      const [pair] = raw.split(";");
      const index = pair.indexOf("=");
      if (index > 0) this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    return { status: response.status, data, headers: response.headers };
  }
}

const visitor = new Client();
const admin = new Client();

console.log(`\n课间纸条 · 接口冒烟测试 (${BASE})\n`);

const health = await visitor.request("/api/health");
ok(health.status === 200 && health.data?.ok === true, "健康检查");

const metaBefore = await visitor.request("/api/meta");
ok(metaBefore.status === 200, "读取统计");
ok(metaBefore.data?.notes >= 0 && Array.isArray(metaBefore.data?.topCourses), "统计字段完整");
ok(
  metaBefore.data?.collegeCounts?.yuanjing > 0 && metaBefore.data?.collegeCounts?.dayuan > 0,
  "两个学院体系都有数据",
);
const notesBefore = metaBefore.data?.notes ?? 0;

const list = await visitor.request("/api/notes?limit=5");
ok(list.status === 200 && Array.isArray(list.data?.notes), "读取纸条列表");
ok(list.data?.notes?.length > 0, "首页不是空页面", `返回 ${list.data?.notes?.length} 张`);
ok(list.data?.notes?.[0]?.course, "纸条包含课程名");
ok(typeof list.data?.notes?.[0]?.yes === "number", "纸条包含真票数");

const create = await visitor.request("/api/notes", {
  method: "POST",
  body: JSON.stringify({
    course,
    body: "这是一条自动化测试纸条，用来验证投稿、投票和管理流程。",
    tag: "useful",
    college: "dayuan",
  }),
});
ok(create.status === 201 && create.data?.note?.id, "匿名投稿成功");
const noteId = create.data?.note?.id;
ok(create.data?.note?.course === course, "投稿返回课程名");
ok(create.data?.note?.college === "dayuan", "投稿保留学院体系");
ok(create.data?.note?.yes === 0 && create.data?.note?.no === 0, "新纸条票数为 0");

const duplicate = await visitor.request("/api/notes", {
  method: "POST",
  body: JSON.stringify({
    course,
    body: "这是一条自动化测试纸条，用来验证投稿、投票和管理流程。",
    tag: "useful",
    college: "dayuan",
  }),
});
ok(duplicate.status === 409, "同一浏览器重复投稿被拒绝", `得到 ${duplicate.status}`);

const badTag = await visitor.request("/api/notes", {
  method: "POST",
  body: JSON.stringify({
    course: `${course}-2`,
    body: "标签不合法应该被拒绝。",
    tag: "fun",
    college: "yuanjing",
  }),
});
ok(badTag.status === 400, "非法标签被拒绝");

const badCollege = await visitor.request("/api/notes", {
  method: "POST",
  body: JSON.stringify({
    course: `${course}-3`,
    body: "没有选择学院体系应该被拒绝。",
    tag: "useful",
  }),
});
ok(badCollege.status === 400, "未选择学院体系被拒绝");

const dayuanList = await visitor.request("/api/notes?college=dayuan&limit=60");
ok(
  dayuanList.status === 200 &&
    dayuanList.data?.notes?.length > 0 &&
    dayuanList.data.notes.every((item) => item.college === "dayuan"),
  "按大院筛选只返回大院纸条",
);

const vote = await visitor.request(`/api/notes/${noteId}/vote`, {
  method: "POST",
  body: JSON.stringify({ value: "yes" }),
});
ok(vote.status === 200 && vote.data?.note?.yes === 1 && vote.data?.note?.myVote === "yes", "投「真的」成功");

const voteAgain = await visitor.request(`/api/notes/${noteId}/vote`, {
  method: "POST",
  body: JSON.stringify({ value: "no" }),
});
ok(voteAgain.status === 409, "同一浏览器重复投票被拒绝", `得到 ${voteAgain.status}`);

const otherVisitor = new Client();
const otherVote = await otherVisitor.request(`/api/notes/${noteId}/vote`, {
  method: "POST",
  body: JSON.stringify({ value: "no" }),
});
ok(otherVote.status === 200 && otherVote.data?.note?.no === 1, "另一个浏览器可独立投票");

const search = await visitor.request(`/api/notes?q=${encodeURIComponent(course)}`);
ok(search.status === 200 && search.data?.notes?.some((item) => item.id === noteId), "按课程搜索命中");

const seedComments = await visitor.request("/api/notes/seed-01/comments");
ok(
  seedComments.status === 200 && seedComments.data?.comments?.length > 0,
  "纸条留言列表可读取",
);

const newComment = await visitor.request(`/api/notes/${noteId}/comments`, {
  method: "POST",
  body: JSON.stringify({ body: "自动化测试留言：这门课点名吗？" }),
});
ok(newComment.status === 201 && newComment.data?.comment?.id, "匿名留言成功");
const commentId = newComment.data?.comment?.id;

const duplicateComment = await visitor.request(`/api/notes/${noteId}/comments`, {
  method: "POST",
  body: JSON.stringify({ body: "自动化测试留言：这门课点名吗？" }),
});
ok(duplicateComment.status === 409, "同一浏览器重复留言被拒绝");

const commentsAfter = await visitor.request(`/api/notes/${noteId}/comments`);
ok(
  commentsAfter.status === 200 && commentsAfter.data?.comments?.length === 1,
  "新留言出现在纸条下",
);

const wrongPassword = await admin.request("/api/admin/login", {
  method: "POST",
  body: JSON.stringify({ password: "definitely-wrong" }),
});
ok(wrongPassword.status === 401, "错误管理密码被拒绝");

const login = await admin.request("/api/admin/login", {
  method: "POST",
  body: JSON.stringify({ password: ADMIN_PASSWORD }),
});
ok(login.status === 200 && login.data?.ok === true, "管理员登录成功");

const adminList = await admin.request("/api/admin/notes");
ok(adminList.status === 200 && Array.isArray(adminList.data?.notes), "管理员读取全部纸条");
ok(adminList.data?.counts?.total >= notesBefore + 1, "管理员统计包含新纸条");

const adminComments = await admin.request(`/api/admin/comments?note_id=${noteId}`);
ok(
  adminComments.status === 200 && adminComments.data?.comments?.length === 1,
  "管理员可读取纸条全部留言",
);

const hideComment = await admin.request(`/api/admin/comments/${commentId}`, {
  method: "PATCH",
  body: JSON.stringify({ status: "hidden" }),
});
ok(hideComment.status === 200, "管理员可隐藏留言");

const commentsAfterHide = await visitor.request(`/api/notes/${noteId}/comments`);
ok(
  commentsAfterHide.status === 200 && commentsAfterHide.data?.comments?.length === 0,
  "隐藏的留言不再出现在公开列表",
);

const showComment = await admin.request(`/api/admin/comments/${commentId}`, {
  method: "PATCH",
  body: JSON.stringify({ status: "visible" }),
});
ok(showComment.status === 200, "管理员可恢复留言");

const hide = await admin.request(`/api/admin/notes/${noteId}`, {
  method: "PATCH",
  body: JSON.stringify({ status: "hidden" }),
});
ok(hide.status === 200, "管理员隐藏纸条");

const publicAfterHide = await visitor.request(`/api/notes?q=${encodeURIComponent(course)}`);
ok(
  publicAfterHide.status === 200 && !publicAfterHide.data?.notes?.some((item) => item.id === noteId),
  "隐藏后纸条不再出现在公示列表",
);

const show = await admin.request(`/api/admin/notes/${noteId}`, {
  method: "PATCH",
  body: JSON.stringify({ status: "visible" }),
});
ok(show.status === 200, "管理员恢复纸条");

const unauthorized = await visitor.request(`/api/admin/notes/${noteId}`, {
  method: "PATCH",
  body: JSON.stringify({ status: "hidden" }),
});
ok(unauthorized.status === 401, "未登录无法隐藏纸条");

const notePage = await visitor.request("/");
ok(notePage.status === 200 && notePage.headers.get("content-type")?.includes("text/html"), "主页 HTML 可访问");

console.log(`\n结果：${passed} 通过，${failed} 失败\n`);
if (failed) process.exit(1);
