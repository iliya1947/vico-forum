import assert from "node:assert/strict";
import { test } from "node:test";
import { codeOwnedBundleInputs, compileExactLocaleNamespaceBundle } from "../app/localization/bundles";
import { catalogDescriptors, canonicalEnglishCatalog } from "../app/localization/catalog";
import { computeSourceFingerprint } from "../app/localization/fingerprint-computation";
import { sourceFingerprint } from "../app/localization/fingerprint";
import { DatabaseManualTranslationSource } from "../app/localization/persistent-sources";
import { PersistentBundleIntegrityError, verifyPersistedCompiledBundle } from "../db/ui-translation-bundle-store";
import { manualTranslationPacks } from "../app/localization/manual-packs";
import { documentCatalogMetaValue, parseDocumentCatalogMeta, restoreDocumentCatalogs } from "../app/localization/document-catalog-wire";
import { prepareDocumentCatalogs } from "../app/localization/document-catalog-prepare.server";
import { shouldCompactDocumentCatalogs } from "../app/localization/document-catalog-request.server";
import { createTranslationRuntime } from "../app/localization/runtime";
import { readPreparedCommonBundle } from "../app/localization/prepared-common.server";
import { TranslationResourceLoader } from "../app/localization/resource-loader";
import { CanonicalEnglishSource, LocalTranslationSource } from "../app/localization/sources";
import type { ResolvedLocaleContext } from "../app/localization/locale";

const objects = [new LocalTranslationSource(manualTranslationPacks), new CanonicalEnglishSource()];
const lc = (tag: string) => ({ translationLocale: tag, fallbackLocales: [] }) as unknown as ResolvedLocaleContext;
const store = { readApproved: async () => [] };
const loader = () => new TranslationResourceLoader(objects, undefined, null,
  (tag, ns, policy) => readPreparedCommonBundle(store, tag, ns, policy));

for (const locale of ["en", "he", "ru"]) {
  test(`static bundle matches canonical keys, values, stale keys and version for ${locale}`, async () => {
    const generated = await readPreparedCommonBundle(store, locale, "common", null);
    assert.ok(generated);
    const expected = await compileExactLocaleNamespaceBundle(locale, "common", objects);
    const { staleKeys, ...compiled } = generated;
    assert.deepEqual(compiled, expected);
    assert.deepEqual(staleKeys, (await objects[0]!.load(locale, ["common"])).staleKeys);
  });
}

test("prepared fast path preserves locale fallbacks and request-local resources", async () => {
  const first = await loader().load(lc("he"), ["common"]);
  const second = await loader().load(lc("he"), ["common"]);
  assert.deepEqual(first, second);
  assert.deepEqual(first.fallbackLocales, ["en"]);
  assert.notEqual(first.resourcesByLocale.he!.common, second.resourcesByLocale.he!.common);
  first.resourcesByLocale.he!.common!.skipToContent = "sentinel";
  assert.notEqual(second.resourcesByLocale.he!.common!.skipToContent, "sentinel");
});

test("runtime rows, non-default generation policy and namespaces retain original resolution", async () => {
  const live = { readApproved: async () => [{} as never] };
  assert.equal(await readPreparedCommonBundle(live, "ru", "common", null), undefined);
  assert.equal(await readPreparedCommonBundle(store, "en", "common", "preset-1"), undefined);
  assert.equal(await readPreparedCommonBundle(store, "en", "authMail", null), undefined);
  let observed = 0;
  const source = { load: async () => { observed++; return { resources: {}, staleKeys: [], version: "empty" }; } };
  const normal = new TranslationResourceLoader([source, ...objects], undefined, null,
    (tag, ns, policy) => readPreparedCommonBundle(live, tag, ns, policy));
  await normal.load(lc("ru"), ["common"]);
  assert.equal(observed, 1, "Russian with persisted source rows must use dynamic path; English must not");
});

test("validated persisted bundle retains priority over any prepared fallback", async () => {
  const expected = await readPreparedCommonBundle(store, "ru", "common", null);
  assert.ok(expected);
  const chosen = { ...expected, bundleVersion: "pinned-persisted" };
  const persisted = { read: async (tag: string) => tag === "ru" ? chosen : undefined };
  const one = new TranslationResourceLoader(objects, persisted, null,
    (tag, ns, policy) => readPreparedCommonBundle(store, tag, ns, policy));
  const result = await one.load(lc("ru"), ["common"]);
  assert.equal(result.bundleVersions.ru?.common, "pinned-persisted");
});

test("generated fingerprints match the raw calculation and do not bless custom descriptors", async () => {
  const descriptors = catalogDescriptors();
  const fingerprints = await Promise.all(descriptors.map(async descriptor => [
    await sourceFingerprint(descriptor), await computeSourceFingerprint(descriptor),
  ]));
  for (const [prepared, raw] of fingerprints) assert.equal(prepared, raw);
  const canonical = canonicalEnglishCatalog.common.skipToContent;
  const edited = { ...canonical, description: canonical.description + " changed" };
  assert.equal(await sourceFingerprint(edited), await computeSourceFingerprint(edited));
  assert.notEqual(await sourceFingerprint(edited), await sourceFingerprint(canonical));
});

test("generated bundle inputs match the raw identity, including removed overrides", async () => {
  for (const locale of ["en", "he", "ru", "fr"]) {
    for (const namespace of Object.keys(canonicalEnglishCatalog)) {
      assert.equal(await codeOwnedBundleInputs(locale, namespace),
        await codeOwnedBundleInputs(locale, namespace, { ...manualTranslationPacks }));
    }
  }
  const copy = structuredClone(manualTranslationPacks);
  delete copy.he!.common!.skipToContent;
  assert.notEqual(await codeOwnedBundleInputs("he", "common", copy),
    await codeOwnedBundleInputs("he", "common"));
});

test("persisted bundles retain dynamic integrity checks with one resource-dependent digest", async () => {
  const bundle = await readPreparedCommonBundle(store, "he", "common", null);
  assert.ok(bundle);
  const original = crypto.subtle.digest;
  let calls = 0;
  crypto.subtle.digest = (...args) => {
    calls++;
    return Reflect.apply(original, crypto.subtle, args) as ReturnType<SubtleCrypto["digest"]>;
  };
  try {
    const verified = await verifyPersistedCompiledBundle(bundle);
    assert.equal(verified.bundleVersion, bundle.bundleVersion);
    assert.deepEqual(verified.resources, bundle.resources);
    assert.equal(calls, 1, "only runtime resource identity should be hashed");
  } finally {
    crypto.subtle.digest = original;
  }
  await assert.rejects(() => verifyPersistedCompiledBundle({
    ...bundle, resources: { ...bundle.resources, skipToContent: "tampered" },
  }), PersistentBundleIntegrityError);
  await assert.rejects(() => verifyPersistedCompiledBundle(bundle, "changed-policy"),
    PersistentBundleIntegrityError);
});

test("approved manual rows are still validated; stale source rows are rejected", async () => {
  const descriptor = canonicalEnglishCatalog.common.skipToContent;
  const current = await computeSourceFingerprint(descriptor);
  const row = {
    locale: "he", namespace: "common", key: descriptor.key,
    origin: "persistent_manual", status: "approved", sourceFingerprint: current,
    translatedPayload: "דילוג לתוכן",
  };
  const source = new DatabaseManualTranslationSource({ readApproved: async () => [row] });
  const result = await source.load("he", ["common"]);
  assert.equal(result.resources.common?.[descriptor.key], row.translatedPayload);
  const stale = new DatabaseManualTranslationSource({
    readApproved: async () => [{ ...row, sourceFingerprint: "0".repeat(64) }],
  });
  const rejected = await stale.load("he", ["common"]);
  assert.deepEqual(rejected.staleKeys, ["common:skipToContent"]);
  assert.equal(rejected.resources.common, undefined);
});

test("only exact HTML documents negotiate build-matched catalog references", () => {
  for (const locale of ["en", "he", "ru"]) {
    for (const path of [`/${locale}`, `/${locale}/`, `/${locale}/sign-in`, `/${locale}/categories/help-solutions?mode=open`]) {
      const url = "https://example.invalid" + path;
      assert.equal(shouldCompactDocumentCatalogs(new Request(url, { headers: { accept: "text/html,application/xhtml+xml,*/*" } })), true);
      assert.equal(shouldCompactDocumentCatalogs(new Request(url)), false);
      assert.equal(shouldCompactDocumentCatalogs(new Request(url, { method: "POST", headers: { accept: "text/html" } })), false);
    }
  }
  const url = "https://example.invalid/he/sign-in";
  for (const accept of ["text/html;q=0,application/json", "*/*;q=1,text/html;q=0.000",
    "text/html,text/html;Q=0.", "text/html;q=broken", "text/html;q=0.1254",
    'application/json; note="in, text/html, parameter"']) {
    assert.equal(shouldCompactDocumentCatalogs(new Request(url, { headers: { accept } })), false, accept);
  }
  for (const accept of ["text/html;q=0.123", "TEXT/HTML ;Q=1.000, */*;q=0.1"]) {
    assert.equal(shouldCompactDocumentCatalogs(new Request(url, { headers: { accept } })), true, accept);
  }
  for (const path of ["/", "/ja/sign-in", "/he.data", "/he/_root.data", "/he/sign-in.data", "/ru/categories/help-solutions.data", "/en/admin", "/api/auth/sign-in"]) {
    assert.equal(shouldCompactDocumentCatalogs(new Request("https://example.invalid" + path, { headers: { accept: "text/html" } })), false);
  }
});

for (const language of ["en", "ru", "he"]) {
  test(`document catalog wire preserves ${language} server rendering and hydration input`, async () => {
    const snapshot = await loader().load(lc(language), ["common"]);
    const compact = prepareDocumentCatalogs(snapshot);
    assert.ok(compact.documentCatalogs?.en);
    const expected = Object.entries(compact.documentCatalogs ?? {}).sort(([a], [b]) => a.localeCompare(b));
    assert.deepEqual(expected.map(([locale]) => locale), language === "en" ? ["en"] : ["en", language]);
    const meta = documentCatalogMetaValue(compact);
    assert.ok(meta);
    assert.deepEqual(parseDocumentCatalogMeta(meta), expected);
    assert.equal(compact.resourcesByLocale.en?.common, undefined);
    assert.ok(JSON.stringify(compact).length < JSON.stringify(snapshot).length / 10);
    const hydrated = JSON.parse(JSON.stringify(compact)) as typeof compact;
    assert.deepEqual(restoreDocumentCatalogs(hydrated), snapshot.resourcesByLocale);
    const old = createTranslationRuntime(snapshot);
    const fresh = createTranslationRuntime(hydrated);
    for (const key of ["productName", "skipToContent", "helpSolutionsNeedsAttentionMode"]) {
      assert.equal(fresh.t(key), old.t(key));
    }
    const restored = restoreDocumentCatalogs(hydrated);
    restored.en!.common!.skipToContent = "sentinel";
    assert.notEqual(restoreDocumentCatalogs(hydrated).en!.common!.skipToContent, "sentinel");
  });
}

test("dynamic catalog versions stay inline and unrecognizable references fail closed", async () => {
  const snapshot = await loader().load(lc("he"), ["common"]);
  snapshot.bundleVersions.he!.common = "f".repeat(64);
  snapshot.resourcesByLocale.he!.common!.skipToContent = "dynamic";
  const compact = prepareDocumentCatalogs(snapshot);
  assert.equal(compact.documentCatalogs?.he, undefined);
  assert.equal(compact.resourcesByLocale.he?.common?.skipToContent, "dynamic");
  assert.deepEqual(restoreDocumentCatalogs(compact), snapshot.resourcesByLocale);
  assert.throws(() => restoreDocumentCatalogs({ ...compact, documentCatalogs: { en: "e".repeat(64) } }),
    /catalog identity mismatch/);
});


test("document catalog marker rejects unknown, duplicate and malformed identities before hydration", () => {
  const hex = "a".repeat(64);
  for (const input of ["", "he", "he:", "ru:" + "f".repeat(63), "he:" + hex + ":extra",
    "ja:" + hex, "he:" + hex + ",he:" + hex]) {
    assert.throws(() => parseDocumentCatalogMeta(input), /Invalid document catalog manifest/);
  }
  assert.deepEqual(parseDocumentCatalogMeta("he:" + hex), [["he", hex]]);
});
