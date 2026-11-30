import { Brand, Footer } from "./components/Header";
import { Icon } from "./components/Icons";

const layers = [
  {
    name: "界面层",
    status: "done",
    detail: "纸条墙、搜索、筛选、投稿抽屉、投票按钮、管理后台。React + 手写 CSS，桌面和手机都可用。",
  },
  {
    name: "数据层",
    status: "done",
    detail: "Cloudflare D1 保存纸条、投票与留言；接口负责按远景 / 大院筛选、去重、隐藏。每位访客一个匿名浏览器标识，一张纸条只能投一次；留言可以继续提问。",
  },
  {
    name: "智能层",
    status: "none",
    detail: "本期没有为了凑层数加入 AI 功能。管理员人工判断违规内容，比让模型猜更稳。",
  },
  {
    name: "实体层",
    status: "none",
    detail: "纯网页项目，不依赖硬件。任何能打开浏览器的设备都可以用。",
  },
];

export function AboutPage() {
  return (
    <>
      <header className="about-topbar">
        <Brand />
        <nav>
          <a href="/#wall">纸条墙</a>
          <a href="/about#how">怎么用</a>
          <a href="/about#ai">AI 使用说明</a>
        </nav>
        <a className="btn btn--ink btn--sm" href="/#wall">
          回到墙上
          <Icon name="arrow-right" size={15} />
        </a>
      </header>

      <main className="about">
        <section className="about-hero">
          <p className="eyebrow">ABOUT THE PROJECT · 2026</p>
          <h1>
            这不是一个课程评价网站，
            <br />
            是<span className="marker">一面选课前的留言墙</span>。
          </h1>
          <p className="about-hero__lede">
            「课间纸条」把上一届同学嘴里的一句话经验留下来，再用「真的 / 过时了」让时间筛一遍。
            不排名老师，不鼓励攻击，只记录上过课的人愿意告诉下一届的事。
          </p>
          <div className="about-hero__meta">
            <span>《人工智能与未来》期末项目</span>
            <span>1–2 人组 · 界面层 + 数据层</span>
            <span>2026.11</span>
          </div>
        </section>

        <section className="about-section" id="how">
          <div className="section-number">01</div>
          <div className="section-body">
            <p className="eyebrow">HOW IT WORKS</p>
            <h2>只用三步，留下一条真话。</h2>
            <div className="step-grid">
              <article>
                <span>1</span>
                <h3>搜课程</h3>
                <p>输入课程名，先看看有没有人写过。没有的话，你正好可以贴第一张。</p>
              </article>
              <article>
                <span>2</span>
                <h3>写一句</h3>
                <p>先选「远景 / 大院」，再写课程名、一句话和标签。不写老师全名，不留姓名学号。</p>
              </article>
              <article>
                <span>3</span>
                <h3>互相验证</h3>
                <p>觉得准就投「真的」，觉得情况变了就投「过时了」。同一张纸条，一个人只能投一次。</p>
              </article>
            </div>
            <div className="about-callout">
              <b>为什么只要一句话？</b>
              <p>
                长评会变成情绪输出，一句话更像课间走廊里的提醒：给分、作业、点名、考试，挑最要紧的说。
              </p>
            </div>
          </div>
        </section>

        <section className="about-section" id="layers">
          <div className="section-number">02</div>
          <div className="section-body">
            <p className="eyebrow">FOUR LAYERS</p>
            <h2>这个项目落在哪几层？</h2>
            <p className="section-intro">
              按课程要求，1–2 人组至少完成「界面层 + 另外一层」。这个项目完成了界面层和数据层；
              管理后台是数据层的一部分，不是单独凑出来的一层。
            </p>
            <div className="layer-grid">
              {layers.map((layer) => (
                <article key={layer.name} className={layer.status === "done" ? "is-done" : "is-none"}>
                  <div className="layer-head">
                    <h3>{layer.name}</h3>
                    <span>{layer.status === "done" ? "已完成" : "本期未使用"}</span>
                  </div>
                  <p>{layer.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-section" id="privacy">
          <div className="section-number">03</div>
          <div className="section-body">
            <p className="eyebrow">ANONYMITY & DATA</p>
            <h2>匿名，但不放任。</h2>
            <div className="two-col">
              <div>
                <h3>我们收什么</h3>
                <ul className="check-list">
                  <li>课程名（必填，最多 30 字）</li>
                  <li>一句评价（必填，最多 70 字）</li>
                  <li>一个标签：水 / 硬 / 有用</li>
                  <li>一个随机匿名浏览器标识，仅用于防重复投票</li>
                </ul>
              </div>
              <div>
                <h3>我们不收什么</h3>
                <ul className="cross-list">
                  <li>姓名、学号、手机号、邮箱</li>
                  <li>老师姓名或可定位到个人的信息</li>
                  <li>精确位置、通讯录、相册权限</li>
                  <li>任何用于广告画像的数据</li>
                </ul>
              </div>
            </div>
            <div className="about-callout about-callout--warm">
              <b>课堂讨论的边界</b>
              <p>
                只讨论课程与教学安排。请勿写出授课老师全名；严禁人身攻击、侮辱、造谣和未经证实的指控。
                留言区同样适用：可以问给分、作业、点名和考试，但不要把讨论变成对个人的攻击。
              </p>
            </div>
            <div className="about-callout about-callout--warm">
              <b>关于「一人一票」的边界</b>
              <p>
                投票按浏览器去重：同一个浏览器对同一张纸条只能投一次，服务端也会拒绝第二次。
                清除浏览器数据后会生成新的匿名标识，这是匿名投票的取舍。我们不使用手机号或学号做强制实名校验。
              </p>
            </div>
            <div className="about-callout">
              <b>内容管理</b>
              <p>
                管理员可以隐藏广告、人身攻击、泄露个人信息或与课程无关的纸条。隐藏不删除原文，
                误操作可以放回；样张数据可以一键清空。
              </p>
            </div>
          </div>
        </section>

        <section className="about-section" id="ai">
          <div className="section-number">04</div>
          <div className="section-body">
            <p className="eyebrow">AI USE STATEMENT</p>
            <h2>AI 做了什么，人决定了什么。</h2>
            <div className="two-col">
              <div>
                <h3>AI 参与的部分</h3>
                <ul className="check-list">
                  <li>把「选课避雷」的想法拆成可测试的最小功能</li>
                  <li>生成 React 页面、API 路由和 D1 表结构的初稿</li>
                  <li>补全响应式样式、空状态和错误状态</li>
                  <li>生成接口冒烟测试与页面截图检查脚本</li>
                </ul>
              </div>
              <div>
                <h3>人保留的判断</h3>
                <ul className="check-list">
                  <li>只收课程、一句话、标签，拒绝加老师评分和排名</li>
                  <li>不做实名，也不假装能完全阻止换浏览器重投</li>
                  <li>样张必须标注「样张」，且管理员可一键清空</li>
                  <li>视觉方向、文案语气、哪些功能不做</li>
                </ul>
              </div>
            </div>
            <p className="ai-note">
              所有 AI 生成的代码都在本地实际运行过：接口测试覆盖投稿、重复投稿、投票、重复投票、
              管理员登录与隐藏；页面在桌面和手机尺寸检查过。AI 没有代替真人提供课程体验，
              上线后的真实纸条来自同学投稿。
            </p>
            <div className="prompt-card">
              <div className="prompt-card__head">
                <span>PROMPT / 需求原话（节选）</span>
                <span>2026.11.23</span>
              </div>
              <p>
                “在选课周中，学弟学妹来看这门课实际坑在哪……每人都可以匿名丢一张短便签（课程名、一句话、标签：水 / 硬 / 有用），
                其他人点「真的」或「过时了」……只留课程和一句评价，不收集姓名学号。”
              </p>
            </div>
          </div>
        </section>

        <section className="about-section" id="log">
          <div className="section-number">05</div>
          <div className="section-body">
            <p className="eyebrow">BUILD LOG</p>
            <h2>从一句想法，到一面墙。</h2>
            <ol className="timeline">
              <li>
                <time>11.23</time>
                <div>
                  <h3>先砍范围</h3>
                  <p>
                    讨论过课程评分、老师标签、评论楼中楼，最后都砍掉。只保留「课程 + 一句话 + 水/硬/有用」
                    和两个反向验证按钮，保证第一次打开就有内容、十秒内能投完一票。
                  </p>
                </div>
              </li>
              <li>
                <time>11.23</time>
                <div>
                  <h3>定数据规则</h3>
                  <p>
                    纸条按课程聚合；同一浏览器对同一张纸条只能投一次；隐藏不删除；管理员只看内容不看人。
                    匿名标识用随机 ID + 签名 Cookie，不存 IP、不存姓名。
                  </p>
                </div>
              </li>
              <li>
                <time>11.24</time>
                <div>
                  <h3>做完界面与数据</h3>
                  <p>
                    React 纸条墙、投稿抽屉、投票、搜索筛选、空状态、样张标记、管理后台和 API 全部跑通；
                    用 18 张标注清楚的样张保证首次打开不是空页面，正式使用前可一键清空。
                  </p>
                </div>
              </li>
              <li>
                <time>11.24</time>
                <div>
                  <h3>测试与部署</h3>
                  <p>
                    本地跑接口冒烟测试和桌面 / 手机截图检查；随后部署到 Cloudflare Workers + D1，
                    并额外发布一个界面预览版本。完整版使用共享数据库；预览版的数据只保存在当前浏览器。
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section className="about-section" id="test">
          <div className="section-number">06</div>
          <div className="section-body">
            <p className="eyebrow">TEST IT YOURSELF</p>
            <h2>老师 / 同学可以这样试。</h2>
            <ol className="test-list">
              <li>
                <b>贴一张：</b>点右上角「写一张」，填课程名和一句话，选标签，提交后看它出现在墙顶。
              </li>
              <li>
                <b>投一票：</b>在任意纸条下点「真的」或「过时了」，数字立刻变化；刷新页面后票还在。
              </li>
              <li>
                <b>试重复投票：</b>同一浏览器再点同一张纸条的另一个按钮，会提示只能投一次。
              </li>
              <li>
                <b>试搜索 / 筛选：</b>搜「电影」，切到「大院」体系、再切到「水」标签，按「最多人验证」排序。
              </li>
              <li>
                <b>试留言：</b>在任意纸条下点「留言 / 问问」，问一句给分、作业或点名；留言会出现在这张纸条下面。
              </li>
              <li>
                <b>试管理：</b>进入 <a href="/admin">/admin</a>，用部署者设置的密码登录，把一张纸条藏起来，
                再回纸条墙确认它消失。
              </li>
            </ol>
            <div className="about-cta">
              <a className="btn btn--primary btn--lg" href="/#wall">
                去纸条墙试试
                <Icon name="arrow-right" size={17} />
              </a>
              <a className="text-link" href="/admin">
                管理员入口
                <Icon name="arrow-up-right" size={16} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
