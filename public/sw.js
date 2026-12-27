/* Basil and Broth — Service Worker (strict allowlist caching)
   Caches ONLY UI shell and static visual assets (offline fallback, CSS, icons,
   splash screens, manifest, dish photos, and fonts).
   NEVER caches:
   - Non-GET requests (POST, PUT, PATCH, DELETE, etc.)
   - /api/* endpoints or Supabase traffic
   - Menu prices (index.html, menu.html, menu.js) or dynamic app logic (app.js)
   - Order status, bookings, shop boards, cart, payments, or authenticated calls */
"use strict";

const CACHE_VERSION = "v1";
const SHELL_CACHE = "bb-shell-" + CACHE_VERSION;
const STATIC_CACHE = "bb-static-" + CACHE_VERSION;
const ALLOWED_CACHES = new Set([SHELL_CACHE, STATIC_CACHE]);
const MAX_STATIC_ENTRIES = 80;

const PRECACHE_SHELL = [
  "/offline.html",
  "/manifest.webmanifest",
  "/styles.css?v=20261227-whole-photos",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-32.png",
  "/icons/favicon-16.png",
  "/icons/favicon.svg"
];

const BLOCKED_HOSTS = [
  /supabase\.(co|in|net)$/i,
  /(stripe|paypal|square|afterpay|zip|ubereats|doordash|menulog|hungrypanda)\./i
];

// Paths that must always hit the network directly (contain prices, status, auth, or live logic).
const BLOCKED_EXACT_PATHS = new Set([
  "/",
  "/index.html",
  "/menu.html",
  "/menu.js",
  "/app.js",
  "/sw.js",
  "/pwa-register.js"
]);

const BLOCKED_PATH_SEGMENTS = /(^|\/)(api|price|prices|pricing|order|orders|booking|bookings|payment|payments|pay|checkout|cart|shop|supabase|webhook|health|login|pin|status)(\/|\.|_|-|$)/i;
const BLOCKED_QUERY_KEYS = /(^|&)(shop|token|pin|order|booking|price|payment|checkout|session)=/i;

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isGoogleFontHost(url) {
  return url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
}

function isBlockedRequest(request, url) {
  if (request.method !== "GET") return true;
  if (request.headers.has("authorization")) return true;
  if (url.protocol !== "https:" && url.protocol !== "http:") return true;
  if (BLOCKED_HOSTS.some((re) => re.test(url.hostname))) return true;
  if (BLOCKED_QUERY_KEYS.test(url.search.slice(1))) return true;
  if (isSameOrigin(url)) {
    if (BLOCKED_EXACT_PATHS.has(url.pathname)) return true;
    if (BLOCKED_PATH_SEGMENTS.test(url.pathname)) return true;
  }
  return false;
}

function isCacheableResponse(response) {
  if (!response || response.status !== 200) return false;
  if (response.type !== "basic" && response.type !== "cors") return false;
  const cc = (response.headers.get("Cache-Control") || "").toLowerCase();
  if (cc.includes("no-store") || cc.includes("private")) return false;
  return true;
}

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxItems) return;
  const excess = keys.length - maxItems;
  await Promise.all(keys.slice(0, excess).map((k) => cache.delete(k)));
}

async function cacheFirst(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (isCacheableResponse(response)) {
    await cache.put(request, response.clone());
    if (limit) trimCache(cacheName, limit).catch(() => {});
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then(async (response) => {
      if (isCacheableResponse(response)) {
        await cache.put(request, response.clone());
        if (limit) trimCache(cacheName, limit).catch(() => {});
      }
      return response;
    })
    .catch(() => null);
  if (cached) return cached;
  const fresh = await networkPromise;
  if (fresh) return fresh;
  return new Response("", { status: 504, statusText: "Offline" });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => !ALLOWED_CACHES.has(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Never intercept or cache POST or any other non-GET request.
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Page navigations stay strictly network-only so prices & Soft Opening Soon
  // lock status are never served stale or stored in Cache Storage.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offline = await caches.match("/offline.html");
        return offline || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
      })
    );
    return;
  }

  // Strictly bypass API, Supabase, prices, orders, bookings, payments, shop & live JS.
  if (isBlockedRequest(request, url)) return;

  if (isSameOrigin(url)) {
    const p = url.pathname;
    if (p === "/offline.html" || p === "/manifest.webmanifest" || p.startsWith("/icons/") || p.startsWith("/splash/")) {
      event.respondWith(cacheFirst(request, SHELL_CACHE));
      return;
    }
    if (p.endsWith(".css")) {
      event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
      return;
    }
    if (p.startsWith("/images/") && /\.(jpe?g|png|webp|avif|gif|svg)$/i.test(p)) {
      event.respondWith(staleWhileRevalidate(request, STATIC_CACHE, MAX_STATIC_ENTRIES));
      return;
    }
    return;
  }

  if (isGoogleFontHost(url)) {
    if (url.hostname === "fonts.gstatic.com") {
      event.respondWith(cacheFirst(request, STATIC_CACHE, MAX_STATIC_ENTRIES));
    } else {
      event.respondWith(staleWhileRevalidate(request, STATIC_CACHE, 20));
    }
  }
});
