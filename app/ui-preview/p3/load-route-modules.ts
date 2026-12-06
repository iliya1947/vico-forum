/** Start route imports in order; a started ES import cannot be canceled. */
export async function loadPreviewRouteModules<T>(
  ids: Iterable<string>,
  importRoute: (id: string) => Promise<T>,
  signal?: AbortSignal,
): Promise<Map<string, T>> {
  signal?.throwIfAborted();
  const modules = new Map<string, T>();
  for (const id of ids) {
    const module = await importRoute(id);
    signal?.throwIfAborted();
    modules.set(id, module);
  }
  return modules;
}
