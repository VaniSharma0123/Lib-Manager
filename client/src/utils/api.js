export async function api(path, options = {}) {
  const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  const response = await fetch(`${apiUrl}/api${path}`, {
    credentials: 'include',
    ...options,
    headers: options.body instanceof FormData ? options.headers : {
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: 'Request failed.' }));
    throw new Error(body.message);
  }
  return response.status === 204 ? null : response.json();
}
