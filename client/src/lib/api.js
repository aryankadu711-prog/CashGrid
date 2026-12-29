// Every call to the backend goes through here, so errors are handled one way.
export async function api(path, options) {
  const res = await fetch(`/api${path}`, options);
  if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
  return res.json();
}
