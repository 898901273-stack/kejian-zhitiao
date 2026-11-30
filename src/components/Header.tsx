import { Icon } from "./Icons";

export function Brand({ small = false }: { small?: boolean }) {
  return (
    <a className={`brand${small ? " brand--small" : ""}`} href="/" aria-label="课间纸条首页">
      <span className="brand__stamp" aria-hidden="true">
        纸
        <i />
      </span>
      <span className="brand__text">
        <b>课间纸条</b>
        <small>COURSE NOTES</small>
      </span>
    </a>
  );
}

export function Header({ onCompose, meta }: { onCompose: () => void; meta: React.ReactNode }) {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Brand />
        <nav className="site-nav" aria-label="主导航">
          <a href="/#wall">纸条墙</a>
          <a href="/about#how">怎么用</a>
          <a href="/about">项目说明</a>
        </nav>
        <div className="site-header__actions">
          <span className="header-count">{meta}</span>
          <button type="button" className="btn btn--ink" onClick={onCompose}>
            <Icon name="plus" size={17} />
            写一张
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="footer-brand">
          <Brand />
          <p>
            一张纸条，一句真话。
            <br />
            让下一个人少踩一个坑。
          </p>
        </div>
        <div className="footer-links">
          <div>
            <h4>逛一逛</h4>
            <a href="/#wall">纸条墙</a>
            <a href="/about#how">怎么用</a>
          </div>
          <div>
            <h4>说清楚</h4>
            <a href="/about#privacy">隐私与匿名</a>
            <a href="/about#ai">AI 使用说明</a>
            <a href="/about#log">开发记录</a>
          </div>
          <div>
            <h4>项目</h4>
            <a href="/about#test">可测试清单</a>
            <a href="/admin">管理入口</a>
          </div>
        </div>
      </div>
      <div className="site-footer__bottom">
        <span>《人工智能与未来》期末项目 · 2026</span>
        <span className="footer-mark">界面层 × 数据层</span>
        <span>不收集姓名 · 学号 · 手机号</span>
      </div>
    </footer>
  );
}
