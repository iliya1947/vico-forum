# User AI — strict full review point 10: UI / UX / accessibility

Frozen implementation: `#403 5f4e93397137d3b892f757422d57e3c49a52df59`.
Current-main reference at point start: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

Fresh source/contract UI review only. Old review verdicts are not evidence. Browser/runtime execution remains a later gate and is not claimed here.

## 19/19 point-10 checks

| Check | Result | Fresh source evidence |
|---|---|---|
| 10.1 Launcher | **PROVEN (source)** | Persistent locale-shell button with visible localized label, `aria-haspopup=dialog`, `aria-controls`, `aria-expanded`, keyboard-native button semantics, safe-area placement and global `:focus-visible` outline. |
| 10.2 Desktop panel | **PROVEN (source)** | Uses native `<dialog>` opened with `show()` on wide viewport; fixed non-modal panel, bounded width/block-size, independent scroll body and no forum inertness. |
| 10.3 Mobile modal | **PROVEN (source)** | At `max-width:48rem`, the same dialog is reopened with `showModal()`, `aria-modal=true`; backdrop/inertness are native and sheet is sized/offset against VisualViewport. |
| 10.4 Focus entry | **PROVEN (source)** | Opening focuses textarea when available, otherwise Close. Deferred admission initially focuses safe dialog control and moves to input only if focus was not intentionally moved elsewhere. |
| 10.5 Focus return | **PROVEN (source)** | Opening stores the triggering element; closing restores focus to it when still connected, otherwise falls back to persistent launcher. |
| 10.6 Focus trap | **PROVEN (source)** | Narrow modal relies on native inertness and explicitly wraps Tab/Shift+Tab across visible enabled controls to prevent Chromium browser-chrome escape at edges. |
| 10.7 Escape / close | **PROVEN (source)** | Native `cancel` is prevented and routed through `close()`; explicit Escape does the same; visible Close button uses the same path. Finish calls `store.end()` then close. |
| 10.8 Live regions | **PROVEN (source)** | Result region is `aria-live=polite aria-atomic=true`; refreshing/pending/replay/error states use `role=status`. |
| 10.9 Pending state | **PROVEN (source)** | Pending status is localized, send is disabled while pending/loading, old result/replay is cleared before request, and focus is kept on textarea instead of the disabled submit button. |
| 10.10 Error state | **PROVEN (source)** | Invalid/changed/unavailable are separately localized; all expose canonical Search and Help links, with no invented recovery action. |
| 10.11 Replay / in-progress state | **PROVEN (source)** | In-progress/completed replay markers have distinct localized statuses, do not display a fabricated answer, and provide only Search/Help fallback until explicit new question. |
| 10.12 RTL | **PROVEN (source)** | Dialog receives canonical locale `dir`; user/model/resource text is wrapped with `bdi dir=auto`; physical-right launcher is intentional for LTR+RTL; mobile sheet applies both safe-area sides. |
| 10.13 Hebrew | **PROVEN (source)** | All 30 panel/state string keys used directly/dynamically by `panel.tsx` have Hebrew manual values; panel direction comes from Hebrew locale registry direction. |
| 10.14 Russian | **PROVEN (source)** | All 30 panel/state string keys used directly/dynamically by `panel.tsx` have Russian manual values. |
| 10.15 English | **PROVEN (source)** | All 30 panel/state string keys used directly/dynamically by `panel.tsx` exist in canonical English catalog. |
| 10.16 Narrow viewport | **PROVEN (source)** | Panel width follows visual viewport/100%, body wraps anywhere, form uses `minmax(0,1fr)` and collapses to one column at ≤20rem; launcher max-width is viewport-bounded. |
| 10.17 Visual viewport / keyboard / reflow | **PROVEN (source)** | On narrow open panel, `visualViewport.resize/scroll` updates CSS height/width/left/bottom variables; absent API falls back to `100dvh`; panel/body are scrollable and max-block-size keeps form reachable. |
| 10.18 Disabled / guest / off | **PROVEN (source)** | Guest panel renders only Sign in/Register gate, no question form. Refreshing state renders status-only body. Local Consultant off returns private 503; client maps it to unavailable and UI offers Search/Help. Provider/config off does not fabricate AI and provider-free local navigation remains possible only when local Consultant is enabled. |
| 10.19 Truthful links / buttons | **PROVEN (source)** | Send is disabled for blank/pending/loading; contextual entry has real dialog target; guest links use safe forum return path; server card URLs are decoded as same-locale canonical paths, answer sources as current topic paths, `moreHref` as exact Search `q`; suggested editor title is text, not a fake link/action. |

## Dialog and focus model

1. The launcher is a native button in the persistent locale shell.
2. The same native `<dialog>` is non-modal on wide screens (`show()`) and modal on narrow screens (`showModal()`).
3. Breakpoint change while open closes then reopens the same dialog in the new modality.
4. Initial focus goes to textarea when it exists, otherwise Close.
5. Narrow modal focus uses native inertness plus explicit first/last Tab wrap.
6. Close/Escape/Finish all converge on the same close lifecycle; focus is restored to the original connected trigger or launcher fallback.
7. Global `:where(a, button, input, textarea, select, summary):focus-visible` supplies a visible focus outline to all Consultant controls.

## Viewport / reflow model

Desktop:
- physical right/bottom placement with safe-area insets;
- width `min(26rem, 100vw - 1.5rem)`;
- bounded max block size with internal scrolling.

Narrow:
- physical viewport left/bottom offsets and width/height are read from `window.visualViewport`;
- listeners cover both viewport resize and scroll and are removed on cleanup;
- fallback variables use `100%` / `100dvh` when the API is absent;
- safe-area top/bottom/left/right are applied;
- at `max-width:20rem` the input/send grid becomes one column;
- long dynamic text uses `overflow-wrap:anywhere`.

The full-screen editor has a higher overlay; desktop Consultant launcher/non-modal panel are hidden while that editor is fullscreen, preventing false overlap.

## Live/error/replay behavior

- refreshing: standalone `role=status`;
- pending: localized `role=status`;
- replay in-progress/completed: distinct localized `role=status`;
- invalid/changed/unavailable: localized `role=status`;
- result container: `aria-live=polite`, `aria-atomic=true`;
- fallback after error/replay exposes real canonical Search and Help links only.

## RU / HE / EN UI-key census

The 30 panel/state keys referenced by `panel.tsx` (including conditional state keys) were mechanically checked against:
- canonical English catalog;
- Russian manual values;
- Hebrew manual values.

Counts:
- panel/state keys: 30
- missing EN: 0
- missing RU: 0
- missing HE: 0

This point proves presence and UI wiring only. Full semantic localization parity, placeholder behavior and response-language policy are point 11.

## Truthful affordance boundary

1. Client rejects card label/instruction keys absent from current i18n runtime.
2. Card hrefs must be same-locale relative paths; retrieval topic cards additionally require canonical topic href form.
3. Grounded answer sources additionally require the current topic path and allowed post anchor.
4. `moreHref` is accepted only as the exact forum Search path with exactly one non-empty bounded `q` parameter and no hash.
5. Editor suggested title is rendered as `<strong>`, not as a clickable action.
6. Send cannot fire from blank input, pending turn or page navigation loading.
7. Guest state renders no question form; its only actions are canonical Sign in/Register links with safe return path.
8. Local-disabled/unavailable requests become an explicit unavailable state with Search/Help fallback; no UI claims an AI operation succeeded.

## Point-10 observation census

After completing all 19 planned UI/UX/accessibility source checks, **no unresolved new point-10 observation remains to send for qualification from this point**.

This does not classify observations retained from other points.

## Point-10 closure self-check

- planned UI/UX/accessibility concerns: 19
- completed source checks: 19
- panel/state UI keys checked EN/RU/HE: 30/30
- missing EN/RU/HE panel/state values: 0/0/0
- unchecked focus lifecycle concerns from this point: 0
- unchecked narrow/viewport source paths from this point: 0
- unresolved truthful-affordance source paths: 0
- old-review verdicts used as proof: 0
- browser/CI used as proof: 0

Later changed-test/browser/acceptance points independently verify runtime behavior; this source conclusion does not pre-claim those gates.
