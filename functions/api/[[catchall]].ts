// Rutas que van DIRECTO al microservicio (bypasando el gateway)
// Útil cuando el gateway da 500 o tiene problemas de routing
const DIRECT_ROUTES: Record<string, string> = {
  "/api/auth/login":    "https://user-bbey.onrender.com/auth/login",
  "/api/auth/register": "https://user-bbey.onrender.com/auth/register",
};

export async function onRequest(context: any) {
  const { request } = context;
  const url = request.url; // En CF Pages Functions la URL está en request.url, NO en context.url
  const method = request.method.toUpperCase();

  console.log(`[CF Proxy] ${method} ${url}`);

  // Manejar preflight CORS
  if (method === "OPTIONS") {
    console.log("[CF Proxy] Responding to OPTIONS preflight");
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, x-user-id",
      },
    });
  }

  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname; // e.g. /api/auth/login

    // ¿Tiene ruta directa configurada?
    let targetUrl: string;
    if (DIRECT_ROUTES[pathname]) {
      targetUrl = DIRECT_ROUTES[pathname] + urlObj.search;
      console.log(`[CF Proxy] DIRECT route → ${targetUrl}`);
    } else {
      targetUrl = new URL(pathname + urlObj.search, "https://gateway-yuvr.onrender.com").toString();
      console.log(`[CF Proxy] GATEWAY route → ${targetUrl}`);
    }

    // Headers mínimos desde cero (no copiamos headers internos de Cloudflare)
    const headers = new Headers();
    const contentType = request.headers.get("Content-Type");
    if (contentType) headers.set("Content-Type", contentType);
    const auth = request.headers.get("Authorization");
    if (auth) headers.set("Authorization", auth);
    const userId = request.headers.get("x-user-id");
    if (userId) headers.set("x-user-id", userId);

    console.log(`[CF Proxy] Headers enviados: Content-Type=${contentType}, Auth=${!!auth}, x-user-id=${userId}`);

    // Leemos el body como texto
    let body: string | null = null;
    if (method !== "GET" && method !== "HEAD") {
      try {
        body = await request.text();
        console.log(`[CF Proxy] Body (primeros 200 chars): ${body?.slice(0, 200)}`);
      } catch (e: any) {
        console.error(`[CF Proxy] Error leyendo body: ${e?.message}`);
        body = null;
      }
    }

    const backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body ?? undefined,
    });

    console.log(`[CF Proxy] Respuesta del backend: ${backendResponse.status} ${backendResponse.statusText}`);

    // Construimos respuesta con CORS
    const responseHeaders = new Headers();
    const respContentType = backendResponse.headers.get("Content-Type");
    if (respContentType) responseHeaders.set("Content-Type", respContentType);
    responseHeaders.set("Access-Control-Allow-Origin", "*");
    responseHeaders.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    responseHeaders.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-user-id");

    return new Response(backendResponse.body, {
      status: backendResponse.status,
      statusText: backendResponse.statusText,
      headers: responseHeaders,
    });

  } catch (err: any) {
    console.error(`[CF Proxy] ERROR inesperado: ${err?.message}`, err);
    return new Response(
      JSON.stringify({ error: "Proxy error", message: err?.message ?? "Unknown error" }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
}
