import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { WallPage } from "./App";
import { AdminPage } from "./Admin";
import { AboutPage } from "./About";
import { PREVIEW } from "./api";
import "./styles.css";

const path = window.location.pathname.replace(/\/+$/, "") || "/";
if (PREVIEW) document.body.classList.add("is-preview");

function Root() {
  return (
    <>
      {PREVIEW ? (
        <div className="preview-badge" role="note">
          界面预览 · 数据只保存在本浏览器
        </div>
      ) : null}
      {path === "/admin" ? <AdminPage /> : path === "/about" ? <AboutPage /> : <WallPage />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
