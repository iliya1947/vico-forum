export default { fetch() { return new Response("Not available", {status: 503, headers: {"Cache-Control": "no-store"}}); } };
