// Keep the history stress fixture separate so it cannot capture product fetch
// before the canonical preview entry installs its local transport.
if (new URLSearchParams(location.search).has("history")) {
  void import("./history");
} else {
  void import("../../../app/ui-preview/main");
}
