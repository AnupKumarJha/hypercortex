/**
 * api/index.mjs — Vercel Serverless Function Entrypoint for HyperCortex (`hypercortex-os`)
 *
 * Reuses the exact zero-dependency core engine, bi-temporal store, 8-tool MCP dispatcher,
 * and Studio REST API handlers from `src/studio/server.mjs`.
 *
 * Serverless-safe:
 *   - Mutable demo workspaces live in `os.tmpdir()/hypercortex-workspaces` when `VERCEL === "1"`.
 *   - Falls back cleanly to a deterministic commit ledger (`mem-xxxxxxx`) if `git` binary is absent.
 *   - Serves `/studio` HTML rewritten to `/studio/styles.css` & `/studio/app.js` so zero asset
 *     collisions occur with the flagship landing page served from `web/`.
 */

import fs from "node:fs";
import path from "node:path";

import {
  PUBLIC_DIR,
  handleStudioApiRequest,
  serveStudioHtmlForSubpath,
} from "../src/studio/server.mjs";

const STUDIO_MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

export default async function handler(req, res) {
  const host = req.headers?.host || "127.0.0.1";
  const proto = req.headers?.["x-forwarded-proto"] || "http";
  const urlObj = new URL(req.url || "/", `${proto}://${host}`);
  const pathname = urlObj.pathname;

  // 1. All /api/* endpoints -> shared HyperCortex Studio API handler
  if (pathname.startsWith("/api/")) {
    await handleStudioApiRequest(req, res, urlObj, {
      port: process.env.VERCEL === "1" ? 443 : Number(process.env.PREVIEW_PORT || 4331),
    });
    return;
  }

  // 2. Mounted /studio & /studio/ -> Studio HTML with collision-free /studio/* asset paths
  if (pathname === "/studio" || pathname === "/studio/") {
    serveStudioHtmlForSubpath(res, "/studio");
    return;
  }

  // 3. Fallback static serving for /studio/* if routed through function
  if (pathname.startsWith("/studio/")) {
    const subPath = decodeURIComponent(pathname.slice("/studio".length));
    const candidate = path.resolve(PUBLIC_DIR, `.${subPath}`);
    if (
      (candidate.startsWith(PUBLIC_DIR + path.sep) || candidate === PUBLIC_DIR) &&
      fs.existsSync(candidate) &&
      fs.statSync(candidate).isFile()
    ) {
      const ext = path.extname(candidate).toLowerCase();
      const buf = fs.readFileSync(candidate);
      res.writeHead(200, {
        "Content-Type": STUDIO_MIME[ext] || "application/octet-stream",
        "Content-Length": buf.length,
        "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=300",
      });
      res.end(buf);
      return;
    }
    serveStudioHtmlForSubpath(res, "/studio");
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ ok: false, error: `Not found: ${pathname}` }));
}
