import {
  createPath, type To,
} from "react-router";

export interface PagesBootstrapIdentity {
  readonly actor: string;
  readonly scenario: string;
  readonly initialPath: string;
}

function isLocalPath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    && ![...value].some(char => char.charCodeAt(0) < 32);
}

function virtualPath(value: string): string {
  if (!isLocalPath(value)) throw new Error("Invalid preview virtual path");
  const parsed = new URL(value, "https://preview-virtual.invalid");
  const normalized = parsed.pathname + parsed.search + parsed.hash;
  // Every consumer receives a path-only value, even after normalization.
  if (parsed.origin !== "https://preview-virtual.invalid" || !isLocalPath(normalized)) {
    throw new Error("Invalid normalized preview virtual path");
  }
  return normalized;
}

function identity(value: string, field: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/u.test(value)) {
    throw new Error("Invalid preview " + field);
  }
  return value;
}

function cacheKey(value: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/u.test(value)) {
    throw new Error("Invalid preview build cache key");
  }
  return value;
}

/** One virtual ↔ Pages bootstrap codec; base comes from the actual hosted entry. */
export function createPagesAddressCodec(pageUrl: URL, identityInfo: PagesBootstrapIdentity, currentBuildKey?: string) {
  const base = new URL(".", pageUrl);
  const actor = identity(identityInfo.actor, "actor");
  const scenario = identity(identityInfo.scenario, "scenario");
  const defaultPath = virtualPath(identityInfo.initialPath);
  const candidate = currentBuildKey ?? pageUrl.searchParams.get("build");
  const buildKey = candidate == null ? undefined : cacheKey(candidate);

  function href(to: string | To): string {
    const raw = typeof to === "string" ? to : createPath(to);
    const path = virtualPath(raw);
    const query = new URLSearchParams();
    query.set("embed", "1");
    query.set("path", path);
    query.set("actor", actor);
    query.set("scenario", scenario);
    if (buildKey !== undefined) query.set("build", buildKey);
    return base.pathname + "?" + query.toString();
  }

  function fromUrl(url: URL, mode: "embedded" | "controller" = "embedded"): string {
    if (url.origin !== base.origin || url.pathname !== base.pathname) {
      throw new Error("Preview bootstrap outside hosted Pages base");
    }
    // Native same-document anchors can append a real fragment to a valid
    // Pages URL. Treat it as the virtual fragment; href() canonicalizes it
    // back inside the path field without changing actor/scenario.
    const applyFragment = (path: string) => {
      if (!url.hash) return path;
      const target = new URL(path, "https://preview-virtual.invalid");
      target.hash = url.hash;
      return virtualPath(target.pathname + target.search + target.hash);
    };
    const fields = url.searchParams;
    if (fields.size === 0) return applyFragment(defaultPath);
    // Inspect the original field multiplicity before interpreting entry mode.
    for (const key of fields.keys()) {
      if (!["embed", "path", "actor", "scenario", "build"].includes(key) || fields.getAll(key).length !== 1) {
        throw new Error("Invalid preview bootstrap fields");
      }
    }
    const embed = fields.get("embed");
    if ((mode === "embedded" ? embed !== "1" : embed !== null && embed !== "0")
      || fields.get("actor") !== actor || fields.get("scenario") !== scenario || !fields.has("path")) {
      throw new Error("Invalid preview bootstrap identity or fields");
    }
    // Bookmarks can outlive a deployment. Validate the old opaque key, then
    // href()/history emit the loaded document's current key, never the old one.
    if (fields.has("build")) cacheKey(fields.get("build")!);
    return applyFragment(virtualPath(fields.get("path")!));
  }

  return { base: base.pathname, actor, scenario, buildKey, href, fromUrl };
}

export { virtualPath as validatePreviewVirtualPath };

/** Match only files belonging to the physical preview artifact directory. */
export function isPagesArtifactPath(url: URL, base: URL): boolean {
  const assets = new URL("assets/", base).pathname;
  return url.origin === base.origin
    && (url.pathname === new URL("source.json", base).pathname
      || (url.pathname.startsWith(assets)
        && /^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.[A-Za-z0-9]+$/u.test(url.pathname.slice(assets.length))));
}
