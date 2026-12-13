#!/usr/bin/env node
/**
 * scripts/preview_vercel.mjs — Local Vercel Production Preview Server (127.0.0.1:4331)
 *
 * Mirrors the exact `vercel.json` routing locally so the full launch experience
 * can be verified end-to-end before deploying to Vercel:
 *   - `/api/*`     -> `api/index.mjs` (Vercel Serverless Handler)
 *   - `/studio`    -> `api/index.mjs` (Studio HTML rewritten for `/studio/*` assets)
 *   - `/studio/*`  -> `src/studio/public/*`
 *   - `/media/*`   -> `media/*` (with full HTTP Range `206 Partial Content` streaming for MP4 video!)
 *   - `/web/*`     -> `web/*`
 *   - `/` & `/*`   -> `web/index.html` & `web/*` (Flagship Launch Website)
 *
 * Zero external npm dependencies. Binds strictly to 127.0.0.1.
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import vercelApiHandler from "../api/index.mjs";
import { PUBLIC_DIR, REPO_ROOT, bootstrapAllWorkspaces } from "../src/studio/server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.join(REPO_ROOT, "web");
const MEDIA_DIR = path.join(REPO_ROOT, "media");
const HOST = "127.0.0.1";
const DEFAULT_PORT = Number.parseInt(process.env.PREVIEW_PORT || "4331", 10) || 4331;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function serveFileSafe(
  req,
  res,
  rootDir,
  relPath,
  { supportRanges = false, fallbackIndex = false, openCors = false, contentTypeOverride = null } = {}
) {
  if (req.method === "OPTIONS" && openCors) {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
    });
    res.end();
    return true;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return true;
  }

  let cleanRel = relPath;
  if (!cleanRel || cleanRel === "/") cleanRel = "/index.html";
  const candidate = path.resolve(rootDir, `.${cleanRel}`);

  if (!candidate.startsWith(rootDir + path.sep) && candidate !== rootDir) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return true;
  }

  let target = candidate;
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    if (fallbackIndex && !path.extname(cleanRel)) {
      const idx = path.join(rootDir, "index.html");
      if (fs.existsSync(idx)) target = idx;
      else return false;
    } else {
      return false;
    }
  }

  const stat = fs.statSync(target);
  const ext = path.extname(target).toLowerCase();
  const contentType = contentTypeOverride || MIME_TYPES[ext] || "application/octet-stream";
  const corsHeaders = openCors ? { "Access-Control-Allow-Origin": "*" } : {};

  // HTTP Range support for crisp HTML5 <video> seeking/chapter jumps
  const rangeHeader = supportRanges ? req.headers.range : null;
  if (rangeHeader && typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace(/^bytes=/, "").split("-");
    const start = Number.parseInt(startStr, 10);
    const end = endStr ? Number.parseInt(endStr, 10) : stat.size - 1;
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start < 0 || end >= stat.size) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      res.end();
      return true;
    }
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=300",
    });
    if (req.method === "HEAD") {
      res.end();
    } else {
      fs.createReadStream(target, { start, end }).pipe(res);
    }
    return true;
  }

  res.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": stat.size,
    "Accept-Ranges": supportRanges ? "bytes" : "none",
    "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=60",
    ...corsHeaders,
  });
  if (req.method === "HEAD") {
    res.end();
  } else {
    fs.createReadStream(target).pipe(res);
  }
  return true;
}

export function createVercelPreviewServer() {
  return http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || "/", `http://${HOST}:${DEFAULT_PORT}`);
      const pathname = decodeURIComponent(urlObj.pathname);

      // 1. /api/* & /studio (HTML entry) -> Vercel serverless handler
      if (pathname.startsWith("/api/") || pathname === "/studio" || pathname === "/studio/") {
        await vercelApiHandler(req, res);
        return;
      }

      // 1b. AI Agent Discovery files (/llms.txt, /llms-full.txt, /.well-known/mcp.json) with open CORS
      if (pathname === "/llms.txt" || pathname === "/llms-full.txt") {
        if (
          serveFileSafe(req, res, WEB_DIR, pathname, {
            openCors: true,
            contentTypeOverride: "text/plain; charset=utf-8",
          })
        ) {
          return;
        }
      }
      if (pathname === "/.well-known/mcp.json") {
        if (
          serveFileSafe(req, res, WEB_DIR, pathname, {
            openCors: true,
            contentTypeOverride: "application/json; charset=utf-8",
          })
        ) {
          return;
        }
      }

      // 2. /studio/* -> src/studio/public/*
      if (pathname.startsWith("/studio/")) {
        const sub = pathname.slice("/studio".length);
        if (serveFileSafe(req, res, PUBLIC_DIR, sub)) return;
        await vercelApiHandler(req, res);
        return;
      }

      // 3. /media/* -> media/* (with HTTP Range byte-streaming for video)
      if (pathname.startsWith("/media/")) {
        const sub = pathname.slice("/media".length);
        if (serveFileSafe(req, res, MEDIA_DIR, sub, { supportRanges: true })) return;
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Media file not found");
        return;
      }

      // 4. /web/* -> web/*
      if (pathname.startsWith("/web/")) {
        const sub = pathname.slice("/web".length);
        if (serveFileSafe(req, res, WEB_DIR, sub)) return;
      }

      // 5. / and /* -> web/ (Flagship Launch Landing Page)
      if (serveFileSafe(req, res, WEB_DIR, pathname, { fallbackIndex: true })) return;

      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`Not Found: ${pathname}`);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: err?.message || "Preview server error" }));
    }
  });
}

export function startVercelPreviewServer({ port = DEFAULT_PORT } = {}) {
  bootstrapAllWorkspaces();
  const server = createVercelPreviewServer();
  return new Promise((resolve) => {
    server.listen(port, HOST, () => {
      console.log(
        `[hypercortex-vercel-preview] Listening on http://${HOST}:${port} (/ -> web/, /studio -> Studio, /media -> media/, /api -> api/index.mjs)`
      );
      resolve(server);
    });
    const shutdown = () => server.close(() => process.exit(0));
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  });
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const portIdx = process.argv.indexOf("--port");
  const port =
    (portIdx !== -1 && Number.parseInt(process.argv[portIdx + 1], 10)) || DEFAULT_PORT;
  startVercelPreviewServer({ port });
}
