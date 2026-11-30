const API_ORIGIN = "https://kejian-zhitiao.butter-ragamuffin.workers.dev";

function securityHeaders(headers) {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
  return headers;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      const origin = request.headers.get("Origin");
      const mutating = request.method !== "GET" && request.method !== "HEAD";
      if (origin && mutating && origin !== url.origin) {
        return new Response(
          JSON.stringify({ error: { code: "bad_origin", message: "请求来源不被允许。" } }),
          { status: 403, headers: securityHeaders(new Headers({ "Content-Type": "application/json" })) },
        );
      }

      const target = new URL(url.pathname + url.search, API_ORIGIN);
      const headers = new Headers(request.headers);
      headers.delete("host");
      headers.delete("origin");
      headers.delete("referer");
      headers.delete("accept-encoding");

      const init = { method: request.method, headers, redirect: "manual" };
      if (mutating && request.body) init.body = request.body;

      let response;
      try {
        response = await fetch(target.toString(), init);
      } catch {
        return new Response(
          JSON.stringify({ error: { code: "upstream_unavailable", message: "数据服务暂时不可用。" } }),
          { status: 502, headers: securityHeaders(new Headers({ "Content-Type": "application/json" })) },
        );
      }

      const out = new Headers();
      for (const [key, value] of response.headers) {
        if (key.toLowerCase() === "set-cookie") continue;
        if (key.toLowerCase() === "content-encoding" || key.toLowerCase() === "content-length") continue;
        out.append(key, value);
      }
      for (const cookie of response.headers.getSetCookie?.() ?? []) {
        out.append("Set-Cookie", cookie);
      }
      securityHeaders(out);
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: out,
      });
    }

    const indexResponse = await env.ASSETS.fetch(
      new Request(new URL("/index.html", url).toString(), {
        method: "GET",
        headers: request.headers,
      }),
    );
    const out = new Headers(indexResponse.headers);
    out.set("Content-Type", "text/html; charset=utf-8");
    out.set("Cache-Control", "no-cache");
    securityHeaders(out);
    return new Response(indexResponse.body, { status: 200, headers: out });
  },
};
