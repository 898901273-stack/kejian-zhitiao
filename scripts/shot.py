import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request

import websocket

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"


class CDP:
    def __init__(self, url):
        self.ws = websocket.create_connection(url, timeout=30)
        self._id = 0
        self.events = []

    def send(self, method, params=None, timeout=30):
        self._id += 1
        req_id = self._id
        self.ws.send(json.dumps({"id": req_id, "method": method, "params": params or {}}))
        deadline = time.time() + timeout
        while time.time() < deadline:
            msg = json.loads(self.ws.recv())
            if msg.get("id") == req_id:
                if "error" in msg:
                    raise RuntimeError(f"{method}: {msg['error']}")
                return msg.get("result", {})
            self.events.append(msg)
        raise TimeoutError(method)

    def wait_event(self, method, timeout=20):
        for index, msg in enumerate(self.events):
            if msg.get("method") == method:
                return self.events.pop(index)
        deadline = time.time() + timeout
        while time.time() < deadline:
            msg = json.loads(self.ws.recv())
            if msg.get("method") == method:
                return msg
            self.events.append(msg)
        raise TimeoutError(method)

    def close(self):
        try:
            self.ws.close()
        except Exception:
            pass

    def evaluate(self, expression, await_promise=False):
        result = self.send(
            "Runtime.evaluate",
            {"expression": expression, "returnByValue": True, "awaitPromise": await_promise},
        )
        return result.get("result", {}).get("value")


def wait_for_devtools(port, timeout=20):
    url = f"http://127.0.0.1:{port}/json/list"
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1) as response:
                pages = json.load(response)
            if pages:
                return pages
        except Exception:
            time.sleep(0.25)
    raise RuntimeError("DevTools did not start")


def capture(cdp, path, full_page, width, height):
    cdp.send(
        "Emulation.setDeviceMetricsOverride",
        {"width": width, "height": height, "deviceScaleFactor": 1, "mobile": width < 700},
    )
    time.sleep(0.35)
    if full_page:
        metrics = cdp.send("Page.getLayoutMetrics")
        size = metrics.get("cssContentSize", metrics.get("contentSize"))
        clip = {"x": 0, "y": 0, "width": max(1, size["width"]), "height": max(1, size["height"]), "scale": 1}
        result = cdp.send(
            "Page.captureScreenshot",
            {"format": "png", "captureBeyondViewport": True, "fromSurface": True, "clip": clip},
        )
    else:
        result = cdp.send(
            "Page.captureScreenshot",
            {"format": "png", "captureBeyondViewport": False, "fromSurface": True},
        )
    data = base64.b64decode(result["data"])
    with open(path, "wb") as handle:
        handle.write(data)
    return len(data)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--full", action="store_true")
    parser.add_argument("--width", type=int, default=1440)
    parser.add_argument("--height", type=int, default=900)
    parser.add_argument("--scroll-y", type=int, default=0)
    parser.add_argument("--wait", type=float, default=2.5)
    args = parser.parse_args()

    port = 9335
    profile = tempfile.mkdtemp(prefix="edge-cdp-")
    process = subprocess.Popen(
        [
            EDGE,
            "--headless=new",
            "--no-sandbox",
            "--disable-gpu",
            "--disable-crash-reporter",
            "--hide-scrollbars",
            "--remote-allow-origins=*",
            f"--remote-debugging-port={port}",
            f"--user-data-dir={profile}",
            f"--window-size={args.width},{args.height}",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        pages = wait_for_devtools(port)
        page = next((item for item in pages if item.get("type") == "page"), pages[0])
        cdp = CDP(page["webSocketDebuggerUrl"])
        cdp.send("Page.enable")
        cdp.send("Runtime.enable")
        cdp.send("Page.addScriptToEvaluateOnNewDocument", {
            "source": "window.__pageErrors=[];window.addEventListener('error',e=>window.__pageErrors.push(String(e.message)));"
        })
        cdp.send(
            "Emulation.setDeviceMetricsOverride",
            {"width": args.width, "height": args.height, "deviceScaleFactor": 1, "mobile": args.width < 700},
        )
        cdp.send("Page.navigate", {"url": args.url})
        cdp.wait_event("Page.loadEventFired")
        time.sleep(args.wait)

        if args.scroll_y:
            cdp.evaluate(f"window.scrollTo(0, {args.scroll_y});")
            time.sleep(1.0)

        state = cdp.evaluate(
            "JSON.stringify({"
            "title: document.title,"
            "errors: window.__pageErrors || [],"
            "ready: document.readyState,"
            "scrollHeight: document.documentElement.scrollHeight,"
            "innerHeight: window.innerHeight,"
            "overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,"
            "bodyText: document.body.innerText.slice(0, 180),"
            "cards: document.querySelectorAll('.note-card:not(.note-card--skeleton)').length,"
            "h1: document.querySelector('h1')?.innerText"
            "})"
        )
        print(state)

        written = capture(cdp, args.out, args.full, args.width, args.height)
        print(f"WROTE {written} bytes -> {args.out}")
        cdp.close()
    finally:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()
        time.sleep(0.4)
        shutil.rmtree(profile, ignore_errors=True)


if __name__ == "__main__":
    main()
