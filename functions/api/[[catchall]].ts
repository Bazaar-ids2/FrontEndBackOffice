export async function onRequest(context: any) {
  const { request, url } = context;

  // Manejar preflight CORS
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, x-user-id",
      },
    });
  }

  // Construimos la URL destino en el gateway
  const urlObj = new URL(url);
  const targetUrl = new URL(urlObj.pathname + urlObj.search, "https://gateway-yuvr.onrender.com");

  // Copiamos los headers originales pero removemos los que pueden causar problemas
  const headers = new Headers(request.headers);
  headers.delete("Origin");
  headers.delete("Host");
  headers.delete("CF-Connecting-IP");
  headers.delete("CF-Ray");
  headers.delete("CF-Visitor");
  headers.delete("X-Forwarded-For");
  headers.delete("X-Forwarded-Proto");
  // Cloudflare decodifica el body antes de darlo a la función,
  // pero reenviar estos headers haría que el backend intente descomprimir
  // un body que ya está en texto plano → body corrupto → credenciales inválidas
  headers.delete("content-encoding");
  headers.delete("content-length");  // se recalcula automáticamente con el nuevo body
  headers.delete("transfer-encoding");

  // Leemos el body explícitamente para evitar que el stream se consuma y llegue vacío
  // Esto es crítico para POST/PUT/PATCH con JSON body (ej: /auth/login)
  let bodyInit: BodyInit | null = null;
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    try {
      bodyInit = await request.arrayBuffer();
    } catch (_) {
      bodyInit = null;
    }
  }

  const backendResponse = await fetch(targetUrl.toString(), {
    method: request.method,
    headers,
    body: bodyInit,
  });

  // Re-construimos la respuesta agregando headers CORS
  const responseHeaders = new Headers(backendResponse.headers);
  responseHeaders.set("Access-Control-Allow-Origin", "*");
  responseHeaders.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  responseHeaders.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-user-id");

  return new Response(backendResponse.body, {
    status: backendResponse.status,
    statusText: backendResponse.statusText,
    headers: responseHeaders,
  });
}
