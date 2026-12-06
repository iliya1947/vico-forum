/** Optional navigation boundary for a browser runtime that hosts virtual URLs.
 * In production Better Auth continues to own its native provider redirect. */
type ProviderNavigation = (url: string) => Promise<boolean>;
let owner: ProviderNavigation | undefined;

export function installProviderNavigation(navigate: ProviderNavigation): () => void {
  if (owner) throw new Error("Provider navigation already installed");
  owner = navigate;
  return () => { if (owner === navigate) owner = undefined; };
}

export async function completeProviderNavigation(data: unknown): Promise<boolean> {
  const navigate = owner;
  if (!navigate) return true;
  if (!data || typeof data !== "object" || !("url" in data) || typeof data.url !== "string"
    || !("redirect" in data) || data.redirect !== false) return false;
  return navigate(data.url);
}
