/**
 * Cloudflare Pages Function — Grafana Cloud Prometheus proxy
 *
 * Route:  /prom-proxy/api/v1/*
 * Target: https://prometheus-prod-67-prod-us-west-0.grafana.net/api/prom/api/v1/*
 *
 * Path mapping:
 *   /prom-proxy/api/v1/query  →  strip /prom-proxy  →  /api/v1/query
 *   then prepend /api/prom  →  /api/prom/api/v1/query  on grafana host
 *
 * Credentials: set GRAFANA_CLOUD_PASSWORD as a Cloudflare Pages Secret.
 */

const GRAFANA_HOST = "https://prometheus-prod-67-prod-us-west-0.grafana.net";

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

  const grafanaUser: string = env.GRAFANA_CLOUD_USER ?? env.VITE_GRAFANA_USER ?? "3270550";
  const grafanaPass: string = env.GRAFANA_CLOUD_PASSWORD ?? env.VITE_GRAFANA_PASSWORD ?? "";
  if (!grafanaPass) {
    return new Response(JSON.stringify({ error: "Grafana credentials not configured" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders() },
    });
  }

  const basicAuth = "Basic " + btoa(`${grafanaUser}:${grafanaPass}`);

  try {
    const urlObj = new URL(request.url);

    // Strip /prom-proxy, keep /api/v1/query → prepend /api/prom
    // Result: https://grafana.net/api/prom/api/v1/query?...
    const withoutPrefix = urlObj.pathname.replace(/^\/prom-proxy/, "");
    const targetUrl = GRAFANA_HOST + "/api/prom" + withoutPrefix + urlObj.search;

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
