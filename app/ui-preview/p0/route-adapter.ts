import { createElement, type ComponentType } from "react";
import { useActionData, useMatches, useParams, useRouteError, useRouteLoaderData } from "react-router";
import type { ActionFunctionArgs, MiddlewareFunction, RouteObject } from "react-router";
import type { PreviewRouteDescriptor } from "../build/route-manifest";
import { normalizePreviewEntryArgs, previewAction, previewLoader } from "./action-bridge";

/** Framework Mode gives route components props; Data Mode does not. */
function withFrameworkComponentProps(id: string, Component: ComponentType<Record<string, unknown>>): ComponentType {
  return function PreviewFrameworkComponent() {
    const loaderData = useRouteLoaderData(id);
    const actionData = useActionData();
    const params = useParams();
    const matches = useMatches();
    return createElement(Component, { loaderData, actionData, params, matches });
  };
}

/** Preserve Framework ErrorBoundary props while keeping the original useRouteError hook working. */
function withFrameworkErrorBoundaryProps(
  id: string,
  ErrorBoundary: ComponentType<Record<string, unknown>>,
): ComponentType {
  return function PreviewFrameworkErrorBoundary() {
    const error = useRouteError();
    const loaderData = useRouteLoaderData(id);
    const actionData = useActionData();
    const params = useParams();
    return createElement(ErrorBoundary, { error, loaderData, actionData, params });
  };
}

/**
 * Convert the generated Framework descriptor tree into Data Router routes.
 * P0 supplies only the selected real modules; unbundled paths are pruned.
 * No product route path, component or loader is rewritten here.
 */
export function createPreviewDataRoutes(
  manifest: PreviewRouteDescriptor,
  modules: ReadonlyMap<string, Record<string, unknown>>,
  normalizeEntries = true,
  origin: () => string = () => window.location.origin,
  mode: "screen" | "resource" = "screen",
): RouteObject[] {
  const used = new Set<string>();

  function convert(descriptor: PreviewRouteDescriptor): RouteObject | null {
    const children = (descriptor.children ?? [])
      .map(convert)
      .filter((route): route is RouteObject => route !== null);
    const module = modules.get(descriptor.id);
    if (!module) {
      if (children.length) {
        throw new Error("UI preview cannot omit ancestor route module: " + descriptor.id);
      }
      return null;
    }
    used.add(descriptor.id);
    const hasComponent = typeof module.default === "function";
    const isResource = !hasComponent && !children.length
      && (typeof module.loader === "function" || typeof module.action === "function");
    if (!hasComponent && !isResource) {
      throw new Error("UI preview route lacks real component or resource handler: " + descriptor.id);
    }
    for (const field of ["loader", "action", "clientAction", "clientLoader"] as const) {
      if (module[field] !== undefined && typeof module[field] !== "function") {
        throw new Error("UI preview route has invalid " + field + ": " + descriptor.id);
      }
    }
    for (const field of ["middleware", "clientMiddleware"] as const) {
      const chain = module[field];
      if (chain !== undefined && (!Array.isArray(chain) || !chain.every(handler => typeof handler === "function"))) {
        throw new Error("UI preview route has invalid " + field + ": " + descriptor.id);
      }
    }
    const normalize = (handler: unknown) => typeof handler === "function" && normalizeEntries
      ? (args: ActionFunctionArgs) => handler(normalizePreviewEntryArgs(args, origin()))
      : handler;
    const normalizedAction = normalize(module.action);
    const normalizedLoader = normalize(module.loader);
    // The screen router executes each registered chain once. Static resource
    // dispatch has no client middleware or client handlers.
    const middleware = [
      ...(mode === "screen" ? (module.clientMiddleware as MiddlewareFunction[] | undefined) ?? [] : []),
      ...((module.middleware as MiddlewareFunction[] | undefined) ?? []),
    ].map(handler => normalizeEntries
      ? ((args, next) => handler(normalizePreviewEntryArgs(args, origin()), next)) as MiddlewareFunction
      : handler);

    const route = {
      id: descriptor.id,
      ...(descriptor.path === undefined ? {} : { path: descriptor.path }),
      ...(descriptor.index === undefined ? {} : { index: descriptor.index }),
      ...(descriptor.caseSensitive === undefined ? {} : { caseSensitive: descriptor.caseSensitive }),
      ...(hasComponent ? {
        Component: withFrameworkComponentProps(descriptor.id, module.default as ComponentType<Record<string, unknown>>),
      } : {}),
      ...(mode === "screen" && typeof module.clientLoader === "function"
        ? { loader: previewLoader(descriptor.id, module, origin) }
        : typeof normalizedLoader === "function" ? { loader: normalizedLoader } : {}),
      ...(mode === "screen" && typeof module.clientAction === "function"
        ? { action: previewAction(descriptor.id, module, origin) }
        : typeof normalizedAction === "function" ? { action: normalizedAction } : {}),
      ...(middleware.length ? { middleware } : {}),
      ...(typeof module.ErrorBoundary === "function"
        ? {
          ErrorBoundary: withFrameworkErrorBoundaryProps(
            descriptor.id, module.ErrorBoundary as ComponentType<Record<string, unknown>>,
          ),
        } : {}),
      ...(module.handle === undefined ? {} : { handle: module.handle }),
      ...(typeof module.shouldRevalidate === "function"
        ? { shouldRevalidate: module.shouldRevalidate } : {}),
      ...(children.length ? { children } : {}),
    } as RouteObject;
    return route;
  }

  const root = convert(manifest);
  if (!root || root.id !== "root") throw new Error("UI preview generated root route is missing");
  for (const id of modules.keys()) {
    if (!used.has(id)) throw new Error("UI preview module not present in generated route tree: " + id);
  }
  return [root];
}
