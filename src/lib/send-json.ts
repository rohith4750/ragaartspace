/** Sends JSON to one of our own API routes and throws its message if it says no. */
export async function sendJson(url: string, body: unknown, method: 'POST' | 'PUT' | 'DELETE' = 'POST') {
  return readAnswer(
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  );
}

/** The same for a form with files. */
export async function sendForm(url: string, form: FormData) {
  return readAnswer(await fetch(url, { method: 'POST', body: form }));
}

async function readAnswer(response: Response) {
  // The host itself may answer with a plain page, for example if a file is too big.
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(result?.error || 'Something went wrong. Please try again.');
  }
  return result;
}
