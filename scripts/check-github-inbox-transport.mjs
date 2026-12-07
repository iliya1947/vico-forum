import assert from "node:assert/strict";
import { createForumControlPublicationBridge } from "../app/forum-control/publication-proof-bridge.mjs";
import { createForumGitHubInboxTransport, ForumInboxTransportUnavailable } from "../app/forum-control/github-inbox-transport.mjs";

const binding = { repositoryId: "123", repositoryOwnerId: "456", appId: "789", installationId: "234", botUserId: "567",
  inboxIssueId: "345", inboxNumber: 7, owner: "fixture-owner", repository: "fixture-inbox" };
const requestId = "10000000-0000-4000-8000-000000000001";
const ref = "10000000-0000-4000-8000-000000000002";
const deliveryId = "10000000-0000-4000-8000-000000000003";
const envelope = { version: 1, kind: "request", ref, requestId };
const receipt = { ...envelope, kind: "receipt" };
const webhookSecret = "synthetic-in-memory-only-webhook-secret";
const encoded = value => JSON.stringify(value);
const origin = "https://api.github.com";
const repoPath = "/repos/fixture-owner/fixture-inbox";
const issuePath = repoPath + "/issues/7";
const tokenPath = "/app/installations/234/access_tokens";
const commentPath = issuePath + "/comments";
const commentReadPath = repoPath + "/issues/comments/444";
const repository = { id: 123, private: true, visibility: "private", owner: { id: 456 } };
const issue = { id: 345, number: 7, state: "open" };
const bot = { id: 567, type: "Bot" };
const comment = (body = encoded(envelope)) => ({ id: 444, body, user: bot,
  performed_via_github_app: { id: 789 }, issue_url: origin + issuePath });
const event = () => ({ action: "created", repository, issue, sender: bot, installation: { id: 234 }, comment: comment() });
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(webhookSecret),
  { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
async function webhook(raw, signed = raw, headers = {}) {
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signed));
  return new Request("https://forum.example.test/api/forum-control/webhook", { method: "POST", body: raw,
    headers: { "Content-Type": "application/json", "X-GitHub-Event": "issue_comment", "X-GitHub-Delivery": deliveryId,
      "X-Hub-Signature-256": "sha256=" + Buffer.from(mac).toString("hex"), ...headers } });
}
const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, hash: "SHA-256",
  publicExponent: new Uint8Array([1, 0, 1]) }, false, ["sign", "verify"]);

let grants = 0, remaining = 100, postBody = encoded(receipt), mode = "ok";
const traffic = [];
const opts = { enabled: true, binding, privateKey: pair.privateKey, webhookSecret,
  async reserveSubrequest() {
    grants++;
    if (remaining <= 0) return false;
    remaining--;
    return true;
  },
  async fetcher(input, init) {
    const req = new Request(input, init), url = new URL(req.url);
    assert.equal(url.origin, origin);
    assert.equal(req.redirect, "manual");
    assert.equal(init.signal instanceof AbortSignal, true);
    traffic.push([req.method, url.pathname, url.search]);
    const auth = req.headers.get("Authorization");
    if (url.pathname === tokenPath) {
      assert.deepEqual(await req.json(), { repository_ids: [123], permissions: { issues: "write" } });
      const [head, claims, sig] = auth.slice(7).split(".");
      assert.deepEqual(JSON.parse(Buffer.from(head, "base64url")), { alg: "RS256", typ: "JWT" });
      const { iss, iat, exp } = JSON.parse(Buffer.from(claims, "base64url"));
      const now = Math.floor(Date.now() / 1000);
      assert.equal(iss, "789"); assert.ok(iat <= now && exp > now && exp - iat <= 600);
      assert.equal(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pair.publicKey,
        Buffer.from(sig, "base64url"), Buffer.from(head + "." + claims)), true);
      return Response.json({ token: "synthetic-token", expires_at: new Date(Date.now() + 3_600_000).toISOString(),
        permissions: mode === "extra-token-authority" ? { issues: "write", actions: "write" } :
          { issues: "write", metadata: "read" }, repositories: [{ id: 123 }] }, { status: 201 });
    }
    assert.equal(auth, "Bearer synthetic-token");
    if (url.pathname === repoPath) {
      if (mode === "redirect") return new Response(null, { status: 307, headers: { Location: "https://ignore.example.test" } });
      return Response.json(mode === "wrong-repo" ? { ...repository, visibility: "internal" } : repository);
    }
    if (url.pathname === issuePath) return Response.json(mode === "wrong-issue" ? { ...issue, pull_request: {} } : issue);
    if (url.pathname === commentPath && req.method === "POST") {
      assert.deepEqual(await req.json(), { body: postBody });
      if (mode === "post-uncertain") throw new Error("synthetic lost response");
      return Response.json(mode === "untrusted-ack" ? { id: 444 } : comment(postBody), { status: 201 });
    }
    if (url.pathname === commentPath) {
      assert.equal(url.searchParams.get("per_page"), "50");
      assert.equal(url.searchParams.get("since"), "2026-11-28T11:59:59.000Z");
      if (mode === "find-miss") return Response.json(Array.from({ length: 50 }, () => comment(encoded(envelope))));
      return Response.json([{ ...comment(postBody), performed_via_github_app: { id: 999 } }, comment(postBody)]);
    }
    if (url.pathname === commentReadPath) {
      if (mode === "read-missing") return new Response(null, { status: 404 });
      if (mode === "read-oversize") return new Response("x".repeat(1048577));
      if (mode === "read-wrong-app") return Response.json({ ...comment(postBody), performed_via_github_app: { id: 999 } });
      return Response.json(comment(postBody));
    }
    throw new Error("Unexpected fixture request");
  },
};

assert.equal(createForumGitHubInboxTransport(), null);
assert.equal(traffic.length, 0);
assert.throws(() => createForumGitHubInboxTransport({ ...opts, reserveSubrequest: undefined }), /configuration/);
assert.throws(() => createForumGitHubInboxTransport({ ...opts, binding: { ...binding, owner: binding.owner + "\n" } }), /binding/);
assert.throws(() => createForumGitHubInboxTransport({ ...opts, binding: { ...binding, url: "https://other.example.test" } }), /binding/);
const transport = createForumGitHubInboxTransport(opts);
const bridge = createForumControlPublicationBridge(transport);
const proof = await bridge.fromRequestWebhook(await webhook(encoded(event())));
assert.equal(await bridge.verifyPublication({ kind: "request", ...proof.publication }, proof.evidence), true);
assert.deepEqual(await transport.verifyRequestWebhook(await webhook(encoded(event()))),
  { deliveryId, commentId: "444", envelope });
for (const edited of [
  { ...event(), action: "edited" }, { ...event(), repository: { ...repository, visibility: "internal" } },
  { ...event(), issue: { ...issue, pull_request: {} } }, { ...event(), installation: { id: 999 } },
  { ...event(), sender: { ...bot, id: 999 } }, { ...event(), comment: comment(encoded(receipt)) },
  { ...event(), comment: comment(encoded({ ...envelope, requestId: requestId + "\n" })) },
  { ...event(), comment: { ...comment(), issue_url: origin + repoPath + "/issues/8" } },
  { ...event(), comment: { ...comment(), performed_via_github_app: { id: 999 } } },
]) assert.equal(await transport.verifyRequestWebhook(await webhook(encoded(edited))), null);
const raw = encoded(event());
assert.equal(await transport.verifyRequestWebhook(await webhook(raw + " ", raw)), null);
assert.equal(await transport.verifyRequestWebhook(await webhook(raw, raw, { "X-GitHub-Event": "issues" })), null);
assert.equal(await transport.verifyRequestWebhook(await webhook(raw.replace('"installation":{"id":234}',
  '"installation":{"id":999,"\\u0069d":234}'))), null);
assert.equal(await transport.verifyRequestWebhook(await webhook(raw + " ".repeat(262144))), null);
assert.equal(traffic.length, 0);
remaining = 0;
await assert.rejects(transport.verifyComment("444", receipt), ForumInboxTransportUnavailable);
assert.equal(traffic.length, 0);
remaining = 100;
const send = await transport.prepareReceiptPublication(receipt);
assert.equal(traffic.length, 3);
assert.equal(traffic.some(([, path]) => path === commentPath), false);
assert.equal(await send(), "444");
await assert.rejects(send(), ForumInboxTransportUnavailable);
assert.equal(traffic.filter(([method, path]) => method === "POST" && path === commentPath).length, 1);
assert.equal(traffic.some(([, path]) => path === commentReadPath), false); // ACK != observed receipt
const candidatePublication = { requestId, ref, commentId: "444" };
const candidate = bridge.forReceiptReadback(candidatePublication);
assert.equal(await bridge.verifyPublication({ kind: "receipt", ...candidatePublication }, candidate), true);
assert.equal(await transport.verifyComment("444", receipt), true);
assert.equal(await transport.verifyComment("444", envelope), false);
const noFetchBefore = traffic.length;
assert.equal(await transport.verifyComment("444/elsewhere", receipt), false);
assert.equal(traffic.length, noFetchBefore);
mode = "read-wrong-app";
assert.equal(await bridge.verifyPublication({ kind: "receipt", ...candidatePublication }, candidate), false);
assert.equal(await transport.verifyComment("444", receipt), false);
mode = "read-missing";
assert.equal(await transport.verifyComment("444", receipt), false);
mode = "read-oversize";
await assert.rejects(transport.verifyComment("444", receipt), ForumInboxTransportUnavailable);
mode = "redirect";
await assert.rejects(transport.verifyComment("444", receipt), ForumInboxTransportUnavailable);
mode = "wrong-repo";
await assert.rejects(transport.prepareReceiptPublication(receipt), ForumInboxTransportUnavailable);
mode = "wrong-issue";
await assert.rejects(transport.prepareReceiptPublication(receipt), ForumInboxTransportUnavailable);
mode = "extra-token-authority";
await assert.rejects(createForumGitHubInboxTransport(opts).verifyComment("444", receipt), ForumInboxTransportUnavailable);
mode = "find-miss";
const beforeMiss = traffic.length;
const since = new Date("2026-11-28T12:00:00.987Z");
assert.equal(await transport.findCandidate(receipt, since), null);
assert.equal(traffic.length - beforeMiss, 4);
assert.equal(traffic.slice(beforeMiss).filter(([method, path]) => method === "GET" && path === commentPath).length, 2);
mode = "ok";
assert.equal(await transport.findCandidate(receipt, since), "444");
mode = "untrusted-ack";
postBody = encoded(envelope);
const requestSend = await transport.prepareRequestPublication(envelope);
await assert.rejects(requestSend(), ForumInboxTransportUnavailable);
mode = "post-uncertain";
const uncertain = await transport.prepareRequestPublication(envelope);
await assert.rejects(uncertain(), ForumInboxTransportUnavailable);
const afterUncertain = traffic.length;
await assert.rejects(uncertain(), ForumInboxTransportUnavailable);
assert.equal(traffic.length, afterUncertain);
assert.ok(grants >= traffic.length);
assert.equal(traffic.some(([, path]) => path.includes("/actions/")), false);
console.log("Native App-only inbox: raw signed webhook, exact identity and envelope, candidate ACK, live readback, bounded search, hard-stop");
