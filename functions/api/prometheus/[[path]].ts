/**
 * Cloudflare Pages Function — Grafana Cloud Prometheus proxy
 *
 * Route:  /api/prometheus/*
 * Target: https://prometheus-prod-67-prod-us-west-0.grafana.net/api/prom/api/v1/*
 *
 * Uses Basic Auth with the reader token. In production, set GRAFANA_CLOUD_PASSWORD
 * as a Cloudflare Pages Secret so it's never exposed to the browser.
 */

const GRAFANA_HOST = "https://prometheus-prod-67-prod-us-west-0.grafana.net";
const GRAFANA_API_BASE = "/api/prom/api/v1";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export async function onRequest(context: any) {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const grafanaUser: string = env.GRAFANA_CLOUD_USER ?? "3270550";
  const grafanaPass: string = env.GRAFANA_CLOUD_PASSWORD ?? "";
  if (!grafanaPass) {
    return new Response(JSON.stringify({ error: "GRAFANA_CLOUD_PASSWORD secret not configured" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders() },
    });
  }

  const basicAuth = "Basic " + btoa(`${grafanaUser}:${grafanaPass}`);

  try {
    const urlObj = new URL(request.url);
    // /api/prometheus/query  →  /api/prom/api/v1/query
    const subPath = urlObj.pathname.replace(/^\/api\/prometheus/, "") || "/";
    const targetUrl = GRAFANA_HOST + GRAFANA_API_BASE + subPath + urlObj.search;

    console.log(`[Prometheus Proxy] ${method} ${targetUrl}`);

    const upstream = await fetch(targetUrl, {
      method,
      headers: {
        Authorization: basicAuth,
        Accept: "application/json",
      },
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
