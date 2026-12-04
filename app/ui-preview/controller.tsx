import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import source from "virtual:vico-ui-preview-source";
import { previewBuildKey } from "./build-key";
import { createPagesAddressCodec, validatePreviewVirtualPath } from "./p0/pages-address";
import { P3_ACTORS, P3_SCENARIOS, type parseP3Bootstrap } from "./p3/scenarios";
import { readThemePreference, type ThemePreference } from "../theme";
import { previewMailLabels, type PreviewMailMessage } from "./p3/preview-mail";
import "../styles.css";
import "./preview.css";

const buildKey = previewBuildKey();

type Selection = Pick<ReturnType<typeof parseP3Bootstrap>, "actor" | "scenario" | "path">;
type ActiveLocale = { tag: string; nativeName: string };

function Controller({ initial }: { initial: Selection }) {
  const [selection, setSelection] = useState(initial);
  const [activeLocales, setActiveLocales] = useState<ActiveLocale[]>([]);
  const [mailMessages, setMailMessages] = useState<PreviewMailMessage[]>([]);
  const [boot, setBoot] = useState(() => ({ ...selection, generation: 0 }));
  const [pathInput, setPathInput] = useState(selection.path);
  const [pathError, setPathError] = useState("");
  const [ready, setReady] = useState(false);
  const [viewport, setViewport] = useState("desktop");
  const [theme, setTheme] = useState<ThemePreference>(readThemePreference);
  const frame = useRef<HTMLIFrameElement>(null);
  const codec = createPagesAddressCodec(new URL(location.href), { ...selection, initialPath: "/en" }, buildKey);
  const src = createPagesAddressCodec(new URL(location.href), { ...boot, initialPath: "/en" }, buildKey).href(boot.path);
  const share = new URL(codec.href(selection.path), location.href);
  share.searchParams.delete("embed");

  const send = (message: object) => frame.current?.contentWindow?.postMessage(message, location.origin);
  const applyTheme = () => send({ type: "vico-preview-theme", theme });
  useEffect(() => {
    history.replaceState(null, "", share.pathname + share.search);
  }, [share.pathname, share.search]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "vico-preview-ready") {
        setReady(true);
        frame.current?.contentWindow?.postMessage({ type: "vico-preview-theme", theme }, location.origin);
        return;
      }
      if (event.data?.type === "vico-preview-theme-changed") {
        const value = event.data.theme;
        if (value === "system" || value === "light" || value === "dark") setTheme(value);
        return;
      }
      if (event.data?.type === "vico-preview-mail" && Array.isArray(event.data.messages)) {
        setMailMessages(event.data.messages.filter((message: unknown): message is PreviewMailMessage =>
          !!message && typeof message === "object" && "id" in message && typeof message.id === "string"
          && "recipient" in message && typeof message.recipient === "string"
          && "purpose" in message && typeof message.purpose === "string"
          && Object.hasOwn(previewMailLabels, message.purpose)));
        return;
      }
      if (event.data?.type !== "vico-preview-path" || typeof event.data.path !== "string") return;
      let path: string;
      try { path = validatePreviewVirtualPath(event.data.path); } catch { return; }
      setSelection(value => value.path === path ? value : { ...value, path });
      setPathInput(path);
      if (Array.isArray(event.data.activeLocales)) {
        setActiveLocales(event.data.activeLocales.filter((value: unknown): value is ActiveLocale =>
          !!value && typeof value === "object" && "tag" in value && typeof value.tag === "string"
          && "nativeName" in value && typeof value.nativeName === "string"));
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [theme]);
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: "vico-preview-theme", theme }, location.origin);
  }, [theme]);

  const restart = (next = selection) => {
    // pagehide runs the old generation's cancellation/Blob/transport cleanup
    // synchronously before its document is detached, including an unfinished boot.
    frame.current?.contentWindow?.dispatchEvent(new Event("pagehide"));
    setReady(false);
    setActiveLocales([]);
    setMailMessages([]);
    setSelection(next);
    setPathInput(next.path);
    setBoot(value => ({ ...next, generation: value.generation + 1 }));
  };
  const navigate = (value: string) => {
    try {
      const path = validatePreviewVirtualPath(value);
      setPathError("");
      send({ type: "vico-preview-navigate", path });
    } catch {
      setPathError("Enter an absolute forum path, for example /en/topics/p0-preview-topic.");
    }
  };
  const virtualUrl = new URL(selection.path, location.origin);
  const firstSegment = virtualUrl.pathname.split("/")[1];
  const locale = activeLocales.find(value => value.tag === firstSegment)?.tag ?? "";
  return <main className="preview-controller">
    <header className="preview-toolbar">
      <div>
        <p className="preview-eyebrow">Vico Forum</p><h1>UI progress preview</h1>
        <p>Synthetic data and simulated services. Changes are temporary.</p>
        <p className="preview-source">Source <code data-source-sha>{source.sourceSha}</code>{source.dirty ? " (local changes)" : ""}
          {" · Fixture schema "}{source.fixtureSchemaVersion}</p>
        <a href={share.href}>Share current preview</a>
      </div>
      <div className="preview-controls">
        <label>Actor<select aria-label="Actor" value={selection.actor} onChange={event => {
          const actor = P3_ACTORS.find(value => value === event.target.value);
          if (actor) restart({ ...selection, actor });
        }}>{P3_ACTORS.map(actor => <option key={actor}>{actor}</option>)}</select></label>
        <label>Scenario<select aria-label="Scenario" value={selection.scenario} onChange={event => restart({ ...selection, scenario: event.target.value })}>
          {P3_SCENARIOS.map(scenario => <option key={scenario}>{scenario}</option>)}
        </select></label>
        <label>Locale<select aria-label="Locale" disabled={!ready || !activeLocales.length} value={locale} onChange={event => {
          const tag = activeLocales.find(value => value.tag === event.target.value)?.tag;
          if (!tag) return;
          const suffix = locale ? virtualUrl.pathname.slice(locale.length + 1) : virtualUrl.pathname === "/" ? "" : virtualUrl.pathname;
          navigate("/" + tag + suffix + virtualUrl.search + virtualUrl.hash);
        }}>{!locale && <option value="" disabled>—</option>}{activeLocales.map(value =>
          <option key={value.tag} value={value.tag}>{value.nativeName}</option>)}</select></label>
        <label>Theme<select aria-label="Theme" value={theme} onChange={event => {
          const value = event.target.value;
          if (value === "system" || value === "light" || value === "dark") setTheme(value);
        }}>{["system", "light", "dark"].map(value => <option key={value}>{value}</option>)}</select></label>
        <label>Viewport<select aria-label="Viewport" value={viewport} onChange={event => setViewport(event.target.value)}>
          {["desktop", "tablet", "mobile"].map(value => <option key={value}>{value}</option>)}
        </select></label>
        <button type="button" onClick={() => restart()}>Reset</button>
      </div>
    </header>
    <form className="preview-controls" onSubmit={event => { event.preventDefault(); navigate(pathInput); }}>
      <label>Forum path<input value={pathInput} onChange={event => setPathInput(event.target.value)} /></label>
      <button type="submit" disabled={!ready}>Go</button>{pathError && <p role="alert">{pathError}</p>}
    </form>
    {selection.scenario === "mail-accepted" && <details className="preview-controls">
      <summary>Preview auth mail (synthetic)</summary>
      {mailMessages.length === 0 ? <p>No delivered auth mail.</p> : <ul>
        {mailMessages.map(message => <li key={message.id}>
          <span>{message.recipient} </span>
          <button type="button" disabled={!ready} onClick={() => send({
            type: "vico-preview-open-mail", id: message.id,
          })}>{previewMailLabels[message.purpose]}</button>
        </li>)}
      </ul>}
    </details>}
    {!ready && <p role="status">Loading forum…</p>}
    <section className="preview-frame-wrap" data-viewport={viewport}>
      <iframe key={boot.generation} ref={frame} className="preview-frame" title="Forum preview" src={src} onLoad={applyTheme} />
    </section>
  </main>;
}

export function mountController(mount: HTMLElement, { actor, scenario, path }: Selection) {
  document.body.classList.add("ui-preview-controller");
  createRoot(mount).render(<Controller initial={{ actor, scenario, path }} />);
}
