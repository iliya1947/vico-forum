import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useMatches } from "react-router";
import type { ResolvedLocaleContext } from "./localization/locale";
import type { TranslationSnapshot } from "./localization/resource-loader";
import { documentCatalogMetaValue } from "./localization/document-catalog-wire";
import { THEME_BOOTSTRAP_SCRIPT } from "./theme";
import "./styles.css";

function isLocaleContext(value: unknown): value is ResolvedLocaleContext {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ResolvedLocaleContext>;
  return (
    typeof candidate.translationLocale === "string" &&
    (candidate.direction === "ltr" || candidate.direction === "rtl")
  );
}

function localeFromLoaderData(value: unknown): ResolvedLocaleContext | undefined {
  if (isLocaleContext(value)) return value;
  if (value && typeof value === "object" && "locale" in value) {
    const locale = (value as Partial<TranslationSnapshot>).locale;
    if (isLocaleContext(locale)) return locale;
  }
  return undefined;
}

export function Layout({ children }: { children: ReactNode }) {
  const matches = useMatches();
  const catalogs = documentCatalogMetaValue(matches.find(match => match.id === "routes/locale-boundary")?.loaderData);
  const locale = matches
    .map((match) => localeFromLoaderData(match.loaderData))
    .find((candidate) => candidate !== undefined);

  return (
    <html
      lang={locale?.translationLocale ?? "en"}
      dir={locale?.direction ?? "ltr"}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {catalogs ? <meta name="vico-document-catalogs" content={catalogs} /> : null}
        <Meta />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
