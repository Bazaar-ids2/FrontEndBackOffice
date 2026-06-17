/**
 * Cloudflare Pages Function — Grafana Cloud Prometheus proxy
 *
 * Route:  /prom-proxy/api/v1/*
 * Target: https://prometheus-prod-67-prod-us-west-0.grafana.net/api/prom/api/v1/*
 *
 * Credentials override order: CF Pages Secret > CF Pages Env Var > hardcoded fallback
 */

const GRAFANA_HOST = "https://prometheus-prod-67-prod-us-west-0.grafana.net";
const FALLBACK_USER = "3270550";
const FALLBACK_PASS = "glc_eyJvIjoiMTc5NDQ0NSIsIm4iOiJiYXphYXItcHJvbWV0aGV1cy1yZWFkZXItcmVhZC10b2tlbiIsImsiOiJPN1M0MXlDZW1pM3pxdjVVeDQzMzdnNXQiLCJtIjp7InIiOiJ1cyJ9fQ==";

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

  const grafanaUser: string = env.GRAFANA_CLOUD_USER ?? env.VITE_GRAFANA_USER ?? FALLBACK_USER;
  const grafanaPass: string = env.GRAFANA_CLOUD_PASSWORD ?? env.VITE_GRAFANA_PASSWORD ?? FALLBACK_PASS;
  const basicAuth = "Basic " + btoa(`${grafanaUser}:${grafanaPass}`);

  try {
    const urlObj = new URL(request.url);
    const withoutPrefix = urlObj.pathname.replace(/^\/prom-proxy/, "");
    const targetUrl = GRAFANA_HOST + "/api/prom" + withoutPrefix + urlObj.search;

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
    return new Response(
      JSON.stringify({ error: "Proxy error", message: err?.message ?? "Unknown error" }),
      {
        status: 502,
        headers: { "Content-Type": "application/json", ...corsHeaders() },
      }
    );
  }
}
