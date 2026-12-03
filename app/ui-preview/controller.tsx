import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import source from "virtual:vico-ui-preview-source";
import { previewBuildKey } from "./build-key";
import { createPagesAddressCodec, validatePreviewVirtualPath } from "./p0/pages-address";
import { P3_ACTORS, P3_SCENARIOS, p3Identity } from "./p3/scenarios";
import { readThemePreference, type ThemePreference } from "../theme";
import "../styles.css";
import "./preview.css";

const buildKey = previewBuildKey();

function initialSelection() {
  const url = new URL(location.href);
  const { actor, scenario } = p3Identity(url);
  const codec = createPagesAddressCodec(url, { actor, scenario, initialPath: "/en" }, buildKey);
  if (url.search) url.searchParams.set("embed", "1");
  return { actor, scenario, path: codec.fromUrl(url) };
}

function Controller() {
  const [selection, setSelection] = useState(initialSelection);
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
      if (event.data?.type !== "vico-preview-path" || typeof event.data.path !== "string") return;
      let path: string;
      try { path = validatePreviewVirtualPath(event.data.path); } catch { return; }
      setSelection(value => value.path === path ? value : { ...value, path });
      setPathInput(path);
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
  const locale = /^\/(en|ru|he)(?:\/|$)/u.exec(selection.path)?.[1] ?? "en";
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
        <label>Locale<select aria-label="Locale" disabled={!ready} value={locale} onChange={event => {
          const path = /^\/(en|ru|he)(?=\/|$)/u.test(selection.path)
            ? selection.path.replace(/^\/(en|ru|he)(?=\/|$)/u, "/" + event.target.value)
            : "/" + event.target.value;
          navigate(path);
        }}>{["en", "ru", "he"].map(value => <option key={value}>{value}</option>)}</select></label>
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
    {!ready && <p role="status">Loading forum…</p>}
    <section className="preview-frame-wrap" data-viewport={viewport}>
      <iframe key={boot.generation} ref={frame} className="preview-frame" title="Forum preview" src={src} onLoad={applyTheme} />
    </section>
  </main>;
}

export function mountController(mount: HTMLElement) {
  document.body.classList.add("ui-preview-controller");
  createRoot(mount).render(<Controller />);
}
