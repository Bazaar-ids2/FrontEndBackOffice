/**
 * Cloudflare Pages Function — Prometheus proxy
 *
 * Proxies /api/prometheus/* → https://runtimemetrics.onrender.com/*
 *
 * The self-hosted Prometheus at runtimemetrics.onrender.com requires no
 * authentication and already scrapes all microservices via remote_write
 * from Render. We proxy through CF Pages to avoid CORS issues in the browser.
 *
 * Route:  /api/prometheus/api/v1/query
 * Target: https://runtimemetrics.onrender.com/api/v1/query
 */

const PROMETHEUS_HOST = "https://runtimemetrics.onrender.com";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export async function onRequest(context: any) {
  const { request } = context;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  try {
    const urlObj = new URL(request.url);

    // Strip /api/prometheus prefix — keep everything else (including /api/v1/query)
    const subPath = urlObj.pathname.replace(/^\/api\/prometheus/, "") || "/";
    const targetUrl = PROMETHEUS_HOST + subPath + urlObj.search;

    console.log(`[Prometheus Proxy] ${method} ${targetUrl}`);

    const upstream = await fetch(targetUrl, {
      method,
      headers: { Accept: "application/json" },
    });

    const respHeaders = new Headers(corsHeaders());
    const ct = upstream.headers.get("Content-Type");
    if (ct) respHeaders.set("Content-Type", ct);

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: respHeaders,
    });
  } catch (err: any) {
    console.error("[Prometheus Proxy] ERROR:", err?.message);
    return new Response(
      JSON.stringify({ error: "Proxy error", message: err?.message ?? "Unknown error" }),
      {
        status: 502,
        headers: { "Content-Type": "application/json", ...corsHeaders() },
      }
    );
  }
}
