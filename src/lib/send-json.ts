/** Sends JSON to one of our own API routes and throws its message if it says no. */
export async function sendJson(url: string, body: unknown, method: 'POST' | 'PUT' = 'POST') {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again.');
  return result;
}
