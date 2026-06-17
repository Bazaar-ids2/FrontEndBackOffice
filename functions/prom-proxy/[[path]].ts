/**
 * Cloudflare Pages Function — Prometheus proxy
 *
 * Mirrors the Vite dev proxy behaviour exactly:
 *   /prom-proxy/* → https://runtimemetrics.onrender.com/*
 *
 * No auth required — runtimemetrics.onrender.com is a public endpoint.
 */

const PROM_HOST = "https://runtimemetrics.onrender.com";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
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
    const withoutPrefix = urlObj.pathname.replace(/^\/prom-proxy/, "");
    const targetUrl = PROM_HOST + withoutPrefix + urlObj.search;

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
    return new Response(
      JSON.stringify({ error: "Proxy error", message: err?.message ?? "Unknown error" }),
      {
        status: 502,
        headers: { "Content-Type": "application/json", ...corsHeaders() },
      }
    );
  }
}
