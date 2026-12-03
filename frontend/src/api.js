const BASE = import.meta.env.VITE_API_URL ?? "/api";

async function request(path, options) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? `Error ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export function searchPlaces(q) {
  return request(`/places?q=${encodeURIComponent(q)}`);
}
