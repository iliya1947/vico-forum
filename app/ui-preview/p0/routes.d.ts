declare module "virtual:vico-ui-preview-routes" {
  export const routeManifest: import("../build/route-manifest").PreviewRouteDescriptor;
  export function importRoute(id: string): Promise<Record<string, unknown>>;
}

declare module "virtual:vico-ui-preview-source" {
  const source: { readonly sourceSha: string; readonly dirty: boolean; readonly fixtureSchemaVersion: number };
  export default source;
}
