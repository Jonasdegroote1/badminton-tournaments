// Client: één plek voor alle requests, met leesbare foutmeldingen
export async function send(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || data?.message || `Fout ${res.status}`);
  return data;
}

export const fetcher = (url) => send("GET", url);
