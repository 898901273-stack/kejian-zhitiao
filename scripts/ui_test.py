import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from shot import CDP, EDGE, capture, wait_for_devtools

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:8787")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "kejian-admin-2026")
PROFILE = tempfile.mkdtemp(prefix="edge-ui-")
PORT = 9336


def js(cdp, expression, await_promise=False):
    return cdp.evaluate(expression, await_promise=await_promise)


def set_value(cdp, selector, value, kind="input"):
    proto = "HTMLTextAreaElement" if kind == "textarea" else "HTMLInputElement"
    expression = f"""
    (() => {{
      const el = document.querySelector({json.dumps(selector)});
      if (!el) return 'missing';
      const setter = Object.getOwnPropertyDescriptor(window.{proto}.prototype, 'value').set;
      setter.call(el, {json.dumps(value)});
      el.dispatchEvent(new Event('input', {{ bubbles: true }}));
      el.dispatchEvent(new Event('change', {{ bubbles: true }}));
      return el.value;
    }})()
    """
    return js(cdp, expression)


def check(condition, label, detail=""):
    if condition:
        print(f"  PASS  {label}")
        return 1
    print(f"  FAIL  {label} {detail}")
    return 0


def main():
    process = subprocess.Popen(
        [
            EDGE,
            "--headless=new",
            "--no-sandbox",
            "--disable-gpu",
            "--disable-crash-reporter",
            "--hide-scrollbars",
            "--remote-allow-origins=*",
            f"--remote-debugging-port={PORT}",
            f"--user-data-dir={PROFILE}",
            "--window-size=1512,1134",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    passed = 0
    try:
        pages = wait_for_devtools(PORT)
        page = next((item for item in pages if item.get("type") == "page"), pages[0])
        cdp = CDP(page["webSocketDebuggerUrl"])
        cdp.send("Page.enable")
        cdp.send("Runtime.enable")
        cdp.send(
            "Emulation.setDeviceMetricsOverride",
            {"width": 1512, "height": 1134, "deviceScaleFactor": 1, "mobile": False},
        )
        cdp.send("Page.navigate", {"url": BASE})
        cdp.wait_event("Page.loadEventFired")
        time.sleep(2)

        initial_cards = js(cdp, "document.querySelectorAll('.note-card:not(.note-card--skeleton)').length")
        passed += check(initial_cards >= 18, "首页渲染纸条卡片", f"cards={initial_cards}")
        passed += check(js(cdp, "document.querySelector('h1')?.innerText.includes('选课之前')"), "主标题正确")
        passed += check(
            not js(cdp, "document.documentElement.scrollWidth > document.documentElement.clientWidth"),
            "桌面端无横向滚动",
        )

        js(cdp, "document.querySelector('.hero__cta .btn--primary').click()")
        time.sleep(0.7)
        passed += check(js(cdp, "document.querySelector('dialog.composer')?.open === true"), "投稿抽屉能打开")
        capture(cdp, "shot-composer.png", False, 1512, 1134)

        course = f"界面自动化测试课{int(time.time()) % 10000}"
        set_value(cdp, "dialog.composer .field input", course)
        set_value(cdp, "dialog.composer .field textarea", "这是一条从界面上提交的测试纸条，用来验证投稿和投票。", "textarea")
        js(cdp, "document.querySelector('.tag-option--gold').click()")
        js(cdp, "document.querySelector('.college-option--dayuan').click()")
        time.sleep(0.2)
        passed += check(
            js(cdp, "document.querySelector('dialog.composer .tag-option--gold').classList.contains('is-active')"),
            "标签可切换",
        )
        passed += check(
            js(cdp, "document.querySelector('dialog.composer .college-option--dayuan').classList.contains('is-active')"),
            "学院体系可切换",
        )
        js(cdp, "document.querySelector('dialog.composer form').requestSubmit()")
        time.sleep(2.2)

        passed += check(js(cdp, "document.querySelector('dialog.composer')?.open === false"), "提交后抽屉关闭")
        passed += check(js(cdp, f"document.body.innerText.includes({json.dumps(course)})"), "新纸条出现在墙上")
        passed += check(js(cdp, "document.querySelector('.toast')?.innerText.includes('纸条已贴上墙')"), "出现成功提示")
        passed += check(
            js(
                cdp,
                f"""
                (() => {{
                  const card = [...document.querySelectorAll('.note-card')].find(c => c.innerText.includes({json.dumps(course)}));
                  return card?.innerText.includes('大院') ?? false;
                }})()
                """,
            ),
            "纸条显示大院体系",
        )
        capture(cdp, "shot-after-create.png", False, 1512, 1134)

        clicked = js(
            cdp,
            f"""
            (() => {{
              const card = [...document.querySelectorAll('.note-card')].find(c => c.innerText.includes({json.dumps(course)}));
              if (!card) return 'no-card';
              card.querySelector('.vote-btn--yes').click();
              return 'clicked';
            }})()
            """,
        )
        time.sleep(1.5)
        passed += check(clicked == "clicked", "新纸条可投票")
        passed += check(
            js(
                cdp,
                f"""
                (() => {{
                  const card = [...document.querySelectorAll('.note-card')].find(c => c.innerText.includes({json.dumps(course)}));
                  return card?.innerText.includes('你投了「真的」') ?? false;
                }})()
                """,
            ),
            "投票状态被记录",
        )

        opened_comments = js(
            cdp,
            f"""
            (() => {{
              const card = [...document.querySelectorAll('.note-card')].find(c => c.innerText.includes({json.dumps(course)}));
              const button = card?.querySelector('.comment-toggle');
              if (!button) return 'no-button';
              button.click();
              return 'clicked';
            }})()
            """,
        )
        time.sleep(1.0)
        passed += check(opened_comments == "clicked", "纸条留言区可展开")
        passed += check(
            js(
                cdp,
                f"""
                (() => {{
                  const card = [...document.querySelectorAll('.note-card')].find(c => c.innerText.includes({json.dumps(course)}));
                  const input = card?.querySelector('.comment-form textarea');
                  if (!input) return false;
                  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
                  setter.call(input, '自动化测试留言：这门课会点名吗？');
                  input.dispatchEvent(new Event('input', {{ bubbles: true }}));
                  return true;
                }})()
                """,
            ),
            "留言输入框可填写",
        )
        time.sleep(0.4)
        js(
            cdp,
            f"""
            (() => {{
              const card = [...document.querySelectorAll('.note-card')].find(c => c.innerText.includes({json.dumps(course)}));
              card?.querySelector('.comment-form')?.requestSubmit();
            }})()
            """,
        )
        time.sleep(1.5)
        passed += check(
            js(
                cdp,
                f"""
                (() => {{
                  const card = [...document.querySelectorAll('.note-card')].find(c => c.innerText.includes({json.dumps(course)}));
                  return card?.innerText.includes('自动化测试留言：这门课会点名吗？') ?? false;
                }})()
                """,
            ),
            "留言显示在纸条下",
        )

        cdp.send("Page.navigate", {"url": f"{BASE}/admin"})
        cdp.wait_event("Page.loadEventFired")
        time.sleep(1.8)
        passed += check(js(cdp, "document.querySelector('.admin-login') !== null"), "管理登录页渲染")
        set_value(cdp, ".password-field input", ADMIN_PASSWORD)
        js(cdp, "document.querySelector('.admin-login form').requestSubmit()")
        time.sleep(2.3)
        passed += check(js(cdp, "document.querySelector('.admin-shell') !== null"), "管理员登录成功")
        passed += check(
            js(cdp, "document.querySelectorAll('.admin-row:not(.admin-row--head)').length >= 18"),
            "后台纸条列表非空",
        )
        capture(cdp, "shot-admin.png", False, 1512, 1134)

        opened_admin_comments = js(
            cdp,
            """
            (() => {
              const row = [...document.querySelectorAll('.admin-row')].find(r => r.innerText.includes('留言'));
              const button = row && [...row.querySelectorAll('button')].find(b => b.innerText.includes('留言'));
              if (!button) return 'no-button';
              button.click();
              return 'clicked';
            })()
            """,
        )
        time.sleep(0.9)
        passed += check(
            opened_admin_comments == "clicked" and
            js(cdp, "document.querySelector('.admin-comments-panel') !== null"),
            "后台可展开留言列表",
        )
        capture(cdp, "shot-admin-comments.png", False, 1512, 1134)

        hidden = js(
            cdp,
            f"""
            (() => {{
              const row = [...document.querySelectorAll('.admin-row')].find(r => r.innerText.includes({json.dumps(course)}));
              if (!row) return 'no-row';
              const button = [...row.querySelectorAll('button')].find(b => b.innerText.includes('藏起来'));
              if (!button) return 'no-button';
              button.click();
              return 'clicked';
            }})()
            """,
        )
        time.sleep(1.8)
        passed += check(hidden == "clicked", "后台可隐藏纸条")
        passed += check(
            js(cdp, "document.body.innerText.includes('已藏起来') || document.body.innerText.includes('已藏')"),
            "隐藏后有状态提示",
        )
        capture(cdp, "shot-admin-hidden.png", False, 1512, 1134)

        js(
            cdp,
            f"""
            (() => {{
              const row = [...document.querySelectorAll('.admin-row')].find(r => r.innerText.includes({json.dumps(course)}));
              const button = row && [...row.querySelectorAll('button')].find(b => b.innerText.includes('放回墙上'));
              if (button) button.click();
            }})()
            """,
        )
        time.sleep(1.2)

        cdp.send("Page.navigate", {"url": BASE})
        cdp.wait_event("Page.loadEventFired")
        time.sleep(2.0)
        js(cdp, "window.scrollTo(0, 1000)")
        time.sleep(0.8)
        passed += check(js(cdp, "document.querySelectorAll('.note-card').length >= 18"), "回到首页仍可正常渲染")

        print(f"\nUI result: {passed} checks passed\n")
        cdp.close()
    finally:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()


if __name__ == "__main__":
    main()
