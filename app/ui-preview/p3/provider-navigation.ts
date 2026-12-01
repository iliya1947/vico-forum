/** Follow only the in-process provider callback once, then hand its real
 * Location to the same virtual router. Never navigate the hosted document
 * to an application API or contact the external provider. */
export async function completeLocalProviderNavigation(target:string, origin:string,
  fetcher: typeof fetch, navigate: (path:string) => Promise<void>): Promise<boolean> {
  const callback = new URL(target,origin);
  if (callback.origin !== origin || callback.pathname !== "/api/auth/callback/google"
    || callback.username || callback.password) throw new Error("Invalid local provider callback");
  const response = await fetcher(callback.href,{method:"GET",redirect:"manual",cache:"no-store"});
  const location = response.headers.get("Location");
  if (response.status !== 302 || !location || !location.startsWith("/") || location.startsWith("//")
    || location.includes("\\")) return false;
  const next = new URL(location,origin);
  if (next.origin !== origin || next.pathname.startsWith("/api/")) return false;
  await navigate(next.pathname + next.search + next.hash);
  return !next.searchParams.has("error") && !next.searchParams.has("linkError");
}
