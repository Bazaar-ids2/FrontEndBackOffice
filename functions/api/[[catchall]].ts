export async function onRequest(context: any) {
  const { request, url } = context;
  
  // Extraemos la ruta real (ej: /api/auth/login)
  const urlObj = new URL(url);
  const targetUrl = new URL(urlObj.pathname + urlObj.search, "https://gateway-yuvr.onrender.com");
  
  // Clonamos el request para poder modificar sus headers
  const newRequest = new Request(targetUrl.toString(), request);
  
  // Removemos el header Origin para imitar el proxy local y evitar bloqueos de CORS
  newRequest.headers.delete("Origin");
  
  // Hacemos el fetch al backend real
  const response = await fetch(newRequest);
  
  // Clonamos la respuesta para asegurarnos de permitir CORS en el frontend si hace falta
  const newResponse = new Response(response.body, response);
  newResponse.headers.set("Access-Control-Allow-Origin", "*");
  
  return newResponse;
}
