/** Browser XHR surface used by the real editor; all application HTTP uses the fetch dispatcher. */
export function installPreviewXhrTransport({
  host, originalXhr, resolveAddress,
}: {
  host: Window & typeof globalThis;
  originalXhr: typeof XMLHttpRequest;
  nativeAsset: (url: URL, method: string) => boolean;
  resolveAddress: (input: string, method: string) => URL;
}) {
  // The resource transport installs its dispatcher before this adapter.
  // Static reads need the same redirect and response-body guards as fetch.
  const dispatchFetch = host.fetch.bind(host);
  const active = new Set<PreviewXhr>();
  let closed = false;
  let draining = false;

  function reportCleanupError() {
    // Callback data is not a trusted diagnostic. Logging must not stop cleanup.
    try { host.console.error("P1_XHR_CALLBACK_FAILED_DURING_CLEANUP"); }
    catch { /* A diagnostic sink must not strand other requests. */ }
  }

  function abortActive() {
    if (draining) return;
    draining = true;
    try {
      for (const request of Array.from(active)) {
        try { request.abort(); }
        catch { reportCleanupError(); }
        finally { active.delete(request); }
      }
    } finally {
      draining = false;
    }
  }

  class PreviewXhr extends EventTarget {
    onload: ((event: ProgressEvent) => void) | null = null;
    onerror: ((event: ProgressEvent) => void) | null = null;
    onabort: ((event: ProgressEvent) => void) | null = null;
    onreadystatechange: ((event: ProgressEvent) => void) | null = null;
    readonly upload = Object.assign(new EventTarget(), {
      onprogress: null as ((event: ProgressEvent) => void) | null,
    });
    responseType: XMLHttpRequestResponseType = "";
    withCredentials = false;
    private url: URL | null = null;
    private method = "";
    private headers = new Headers();
    private responseHeaders = new Headers();
    private controller: AbortController | null = null;
    private state = 0;
    private statusValue = 0;
    private statusTextValue = "";
    private textValue = "";
    private sent = false;
    private finished = false;

    get readyState() { return this.state; }
    get status() { return this.statusValue; }
    get statusText() { return this.statusTextValue; }
    get responseText() { return this.textValue; }
    get response() { return this.textValue; }
    get responseURL() { return this.state === 0 ? "" : this.url?.href ?? ""; }

    getResponseHeader(name: string) {
      return this.state >= 2 ? this.responseHeaders.get(name) : null;
    }
    getAllResponseHeaders() {
      return this.state >= 2
        ? Array.from(this.responseHeaders, ([name, value]) => name + ": " + value + "\r\n").join("")
        : "";
    }

    private emit(type: "load" | "error" | "abort" | "readystatechange") {
      const event = new ProgressEvent(type);
      const callProperty = () => this["on" + type as keyof Pick<PreviewXhr,
        "onload" | "onerror" | "onabort" | "onreadystatechange">]?.(event);
      if (draining) {
        try { callProperty(); }
        catch { reportCleanupError(); }
      } else callProperty();
      this.dispatchEvent(event);
    }
    private changeState(value: number) {
      this.state = value;
      this.emit("readystatechange");
    }
    private progress(loaded: number, total: number, lengthComputable: boolean) {
      const options = { lengthComputable, loaded, total };
      this.upload.onprogress?.(new ProgressEvent("progress", options));
      this.upload.dispatchEvent(new ProgressEvent("progress", options));
    }
    private complete(type: "load" | "error" | "abort") {
      if (this.finished) return;
      this.finished = true;
      active.delete(this);
      if (type === "abort") {
        this.statusValue = 0;
        this.statusTextValue = "";
        this.responseHeaders = new Headers();
        this.textValue = "";
      }
      this.changeState(type === "abort" ? 0 : 4);
      this.emit(type);
    }

    open(method: string, url: string, asynchronous = true) {
      if (!asynchronous) throw new Error("P1 synchronous XMLHttpRequest is unsupported");
      if (this.sent && !this.finished) this.abort();
      this.method = method.toUpperCase();
      this.url = resolveAddress(url, this.method);
      this.headers = new Headers();
      this.responseHeaders = new Headers();
      this.statusValue = 0;
      this.statusTextValue = "";
      this.textValue = "";
      this.controller = null;
      this.sent = false;
      this.finished = false;
      this.changeState(1);
    }

    setRequestHeader(name: string, value: string) {
      if (this.sent || this.readyState !== 1) {
        throw new DOMException("XHR headers require OPENED state", "InvalidStateError");
      }
      this.headers.append(name, value);
    }

    send(body: BodyInit | null = null) {
      if (closed || draining || !this.url || this.sent || this.readyState !== 1) {
        throw new DOMException("XHR request is not open", "InvalidStateError");
      }
      if (this.responseType !== "" && this.responseType !== "text") {
        throw new Error("P1 XHR responseType unsupported: " + this.responseType);
      }
      this.sent = true;
      const controller = new AbortController();
      this.controller = controller;
      const isCurrent = () => this.controller === controller && !this.finished && !controller.signal.aborted;
      active.add(this);
      const url = this.url.href;
      const method = this.method;
      if (body instanceof Blob) {
        queueMicrotask(() => {
          if (isCurrent()) {
            this.progress(body.size, body.size, true);
          }
        });
      }
      void (async () => {
        try {
          if (this.url?.origin !== host.location.origin) {
            throw new TypeError("P1 external XMLHttpRequest denied: " + this.url?.origin);
          }
          const response = await dispatchFetch(url, {
            method, headers: this.headers,
            body: method === "GET" || method === "HEAD" ? null : body,
            credentials: this.withCredentials ? "include" : "same-origin",
            signal: controller.signal,
          });
          // If cancellation arrived before reading, discard an unclaimed body.
          const canRead = () => {
            if (isCurrent()) return true;
            if (response.body && !response.body.locked) void response.body.cancel().catch(() => {});
            return false;
          };
          if (!canRead()) return;
          this.statusValue = response.status;
          this.statusTextValue = response.statusText;
          this.responseHeaders = response.headers;
          this.changeState(2);
          if (!canRead()) return;
          const text = await response.text();
          if (!isCurrent()) return;
          this.textValue = text;
          this.complete("load");
        } catch {
          if (isCurrent()) this.complete("error");
        }
      })();
    }

    abort() {
      if (!this.sent || this.finished) return;
      this.controller?.abort(new DOMException("XHR aborted", "AbortError"));
      this.complete("abort");
    }
  }

  host.XMLHttpRequest = PreviewXhr as unknown as typeof XMLHttpRequest;
  return {
    reset() {
      if (closed) throw new Error("P1 XMLHttpRequest transport disposed");
      abortActive();
    },
    dispose() {
      if (closed) return;
      closed = true;
      try { abortActive(); }
      finally {
        if (host.XMLHttpRequest === (PreviewXhr as unknown as typeof XMLHttpRequest)) {
          host.XMLHttpRequest = originalXhr;
        }
      }
    },
  };
}
