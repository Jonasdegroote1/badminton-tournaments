// Gooit een fout bij een mislukte request, zodat we nooit een foutobject als lijst gebruiken
export async function fetcher(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || data?.message || `Fout ${res.status}`);
  return data;
}
