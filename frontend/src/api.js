const BASE = import.meta.env.VITE_API_URL ?? "/api";

async function request(path, options) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const error = new Error(data.error ?? `Error ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return res.status === 204 ? null : res.json();
}

export function searchPlaces(q) {
  return request(`/places?q=${encodeURIComponent(q)}`);
}
function send(method, path, body, code) {
  const headers = { "Content-Type": "application/json" };
  if (code) headers.Authorization = `Bearer ${code}`;
  return request(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function getPlace(slug) {
  return request(`/places/${encodeURIComponent(slug)}`);
}

export function getThreads(slug) {
  return request(`/places/${encodeURIComponent(slug)}/threads`);
}

export function createThread(slug, thread, code) {
  const path = `/places/${encodeURIComponent(slug)}/threads`;
  return send("POST", path, thread, code);
}

export function slugify(text) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

 export function getThread(id) {
    return request(`/threads/${id}`);
  }

  export function getVersions(id) {
    return request(`/threads/${id}/versions`);
  }

  export function editThread(id, thread, code) {
    return send("PUT", `/threads/${id}`, thread, code);
  }

  export function getComments(id) {
    return request(`/threads/${id}/comments`);
  }

  export function createComment(id, body, code) {
    return send("POST", `/threads/${id}/comments`, { body }, code);
  }

  export function deleteComment(id, code) {
    return send("DELETE", `/comments/${id}`, null, code);
  }

  export function getUser(publicId) {
    return request(`/users/${encodeURIComponent(publicId)}`);
  }

  export function getMe(code) {
    return send("GET", "/me", null, code);
  }