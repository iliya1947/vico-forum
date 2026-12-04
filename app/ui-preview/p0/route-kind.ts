type RouteModule = Readonly<Record<string, unknown>>;

/** These are original Vite module exports, not compiler-created placeholders.
 * Framework accepts non-null default components, including React exotic
 * components (memo, forwardRef, lazy). An invalid export must not silently
 * reclassify a screen as an HTTP resource. */
export function hasRouteComponent(module: RouteModule): boolean {
  return module.default != null;
}

export function isResourceModule(module: RouteModule): boolean {
  return !hasRouteComponent(module)
    && (typeof module.loader === "function" || typeof module.action === "function");
}
