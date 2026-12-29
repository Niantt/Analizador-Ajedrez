// Link corto para compartir partidas. Necesita un KV enlazado con el nombre LINKS.
const CORS = { 'Access-Control-Allow-Origin': '*' };

export async function onRequestPost({ request, env }) {
  const data = await request.text();
  if (data.length > 60000 || !/^#pj?=[\w-]+$/.test(data))
    return new Response('Datos no válidos', { status: 400, headers: CORS });
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
  await env.LINKS.put(id, data);
  return new Response(id, { headers: CORS });
}

export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get('id');
  const data = id && await env.LINKS.get(id);
  return new Response(data || 'No encontrado', { status: data ? 200 : 404, headers: CORS });
}
