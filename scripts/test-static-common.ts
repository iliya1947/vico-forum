import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RouterContextProvider } from "react-router";
import { commonTranslationDataSnapshot, commonTranslationDocumentSnapshot, commonTranslationSnapshot } from "../app/localization/common-snapshot.server";
import { uiTranslationStoreContext } from "../app/localization/request-context";
import { staticCommonBundles } from "../app/localization/generated/static-common";
import { codeOwnedBundleInputs, compileExactLocaleNamespaceBundle } from "../app/localization/bundles";
import { catalogDescriptors, canonicalEnglishCatalog } from "../app/localization/catalog";
import { computeSourceFingerprint } from "../app/localization/fingerprint-computation";
import { sourceFingerprint } from "../app/localization/fingerprint";
import { DatabaseManualTranslationSource } from "../app/localization/persistent-sources";
import { PersistentBundleIntegrityError, verifyPersistedCompiledBundle } from "../db/ui-translation-bundle-store";
import { manualTranslationPacks } from "../app/localization/manual-packs";
import { documentCatalogMetaValue, parseDocumentCatalogMeta, restoreDocumentCatalogs } from "../app/localization/document-catalog-wire";
import { prepareDocumentCatalogs } from "../app/localization/document-catalog-prepare.server";
import { isCatalogDataRequest, readDataCatalogVersions, shouldCompactDocumentCatalogs } from "../app/localization/document-catalog-request.server";
import { createTranslationRuntime } from "../app/localization/runtime";
import { createServerCommonTranslation } from "../app/localization/common-translation-runtime";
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

function makeDocumentSnapshotTestContext() {
  const ctx = new RouterContextProvider();
  const count={read:0,approved:0};
  ctx.set(uiTranslationStoreContext,{read:async()=>{count.read++;return undefined;},readApproved:async()=>{count.approved++;return [];}});
  return {ctx,count};
}
const snapshotMutationSentinel='not authored text test snapshotMutationSentinel';
for(const tag of ['en','ru','he'] as const) for(const order of ['first-document','first-full'] as const)test(tag+' '+order, async()=>{
  const {ctx,count}=makeDocumentSnapshotTestContext();
  const locale=lc(tag);
  const wanted=staticCommonBundles[tag].resources.skipToContent;
  const readFull=()=>commonTranslationSnapshot(ctx,locale);
  const readDoc=()=>commonTranslationDocumentSnapshot(ctx,locale);
  const [full,doc] = order==='first-document'
    ? await (async()=>{const b=readDoc(); const a=readFull(); return Promise.all([a,b]);})()
    : await Promise.all([readFull(),readDoc()]);
  assert.equal(await readFull(),full);
  assert.equal(doc.resourcesByLocale[tag]?.common,undefined);
  assert.equal(doc.documentCatalogs?.[tag],full.bundleVersions[tag]?.common);
  assert.equal(doc.documentCatalogs?.en,full.bundleVersions.en?.common);
  assert.ok(documentCatalogMetaValue(doc));
  assert.deepEqual(restoreDocumentCatalogs(doc),full.resourcesByLocale);
  assert.notStrictEqual(full.resourcesByLocale[tag]?.common,staticCommonBundles[tag].resources);
  const parsed=JSON.parse(JSON.stringify(doc)) as typeof doc;
  assert.deepEqual(restoreDocumentCatalogs(parsed),full.resourcesByLocale);
  full.resourcesByLocale[tag]!.common!.skipToContent=snapshotMutationSentinel;
  assert.equal(staticCommonBundles[tag].resources.skipToContent,wanted);
  const a=createTranslationRuntime(doc),b=createTranslationRuntime(doc),c=createTranslationRuntime(parsed);
  a.addResource(tag,'common','skipToContent',snapshotMutationSentinel);
  assert.equal(a.t('skipToContent'),snapshotMutationSentinel);
  assert.equal(b.t('skipToContent'),wanted);
  assert.equal(c.t('skipToContent'),wanted);
  assert.equal((await commonTranslationSnapshot(makeDocumentSnapshotTestContext().ctx,lc(tag))).resourcesByLocale[tag]?.common?.skipToContent,wanted);
  assert.deepEqual(count,tag==='en'?{read:0,approved:0}:{read:1,approved:1});
});
test('dynamic ru remains inline next to the stripped build EN catalog',async()=>{
  const {ctx}=makeDocumentSnapshotTestContext();
  const ru={...staticCommonBundles.ru,resources:{...staticCommonBundles.ru.resources,skipToContent:snapshotMutationSentinel},bundleVersion:'runtime-bundle'};
  ctx.set(uiTranslationStoreContext,{read:async(tag)=>tag==='ru'?ru:undefined,readApproved:async()=>[]});
  const locale=lc('ru');
  const [doc,full]=await Promise.all([commonTranslationDocumentSnapshot(ctx,locale),commonTranslationSnapshot(ctx,locale)]);
  assert.equal(doc.documentCatalogs?.ru,undefined);
  assert.equal(doc.resourcesByLocale.ru?.common?.skipToContent,snapshotMutationSentinel);
  assert.ok(doc.documentCatalogs?.en);
  assert.equal(doc.resourcesByLocale.en?.common,undefined);
  assert.deepEqual(restoreDocumentCatalogs(doc),full.resourcesByLocale);
  assert.throws(()=>restoreDocumentCatalogs({...doc,documentCatalogs:{en:'f'.repeat(64)}}),/identity mismatch/);
  assert.throws(()=>restoreDocumentCatalogs({...doc,resourcesByLocale:{...doc.resourcesByLocale,en:{common:{skipToContent:snapshotMutationSentinel}}}}),/identity mismatch/);
});


test("verified persisted catalog with the same version keeps the existing compact contract", async () => {
  const { ctx } = makeDocumentSnapshotTestContext();
  const prepared = staticCommonBundles.he;
  const persisted = { ...prepared, resources: { ...prepared.resources } };
  let compiledReads = 0;
  let approvedReads = 0;
  ctx.set(uiTranslationStoreContext, {
    read: async (tag) => {
      if (tag !== "he") return undefined;
      compiledReads++;
      await new Promise<void>((resolve) => setTimeout(resolve, 1));
      return persisted;
    },
    readApproved: async () => { approvedReads++; return []; },
  });
  const locale = lc("he");
  const [firstFull, doc, secondFull] = await Promise.all([
    commonTranslationSnapshot(ctx, locale),
    commonTranslationDocumentSnapshot(ctx, locale),
    commonTranslationSnapshot(ctx, locale),
  ]);
  assert.equal(firstFull, secondFull);
  assert.equal(compiledReads, 1);
  assert.equal(approvedReads, 0);
  assert.equal(doc.documentCatalogs?.he, prepared.bundleVersion);
  assert.equal(doc.resourcesByLocale.he?.common, undefined);
  assert.deepEqual(restoreDocumentCatalogs(doc), firstFull.resourcesByLocale);
});

test("read-only server translator only reuses same-build guest Common catalog chains", async () => {
  const snapshots = await Promise.all(["en", "ru", "he"].map(async tag =>
    prepareDocumentCatalogs(await loader().load(lc(tag), ["common"]))));
  for (const doc of snapshots) {
    const instance = createServerCommonTranslation(doc, true);
    const second = createServerCommonTranslation({ ...doc }, true);
    assert.strictEqual(instance, second);
    assert.notStrictEqual(instance, createServerCommonTranslation(doc, false));
    assert.equal(instance.t("authEmailHeading"), createTranslationRuntime(doc).t("authEmailHeading"));
    assert.deepEqual(Object.keys(instance.i18n).sort(), ["dir", "language", "resolvedLanguage"]);
    assert.ok(Object.isFrozen(instance) && Object.isFrozen(instance.i18n) && Object.isFrozen(instance.t));
  }
  assert.notStrictEqual(createServerCommonTranslation(snapshots[0]!, true),
    createServerCommonTranslation(snapshots[2]!, true));
});

test("server translator does not share inline, mismatched or altered locales", async () => {
  const full = await loader().load(lc("he"), ["common"]);
  const compact = prepareDocumentCatalogs(full);
  const base = createServerCommonTranslation(compact, true);
  assert.throws(() => createServerCommonTranslation({ ...compact,
    documentCatalogs: { ...compact.documentCatalogs, he: "f".repeat(64) },
  }, true), /catalog identity mismatch/);
  const alteredFallback = { ...compact, fallbackLocales: [] };
  const altered = createServerCommonTranslation(alteredFallback, true);
  assert.notStrictEqual(altered, base);
  assert.notStrictEqual(altered, createServerCommonTranslation(alteredFallback, true));
  const dynamic = await loader().load(lc("he"), ["common"]);
  dynamic.bundleVersions.he!.common = "a".repeat(64);
  dynamic.resourcesByLocale.he!.common!.authEmailHeading = snapshotMutationSentinel;
  const mixed = prepareDocumentCatalogs(dynamic);
  const live = createServerCommonTranslation(mixed, true);
  assert.notStrictEqual(live, createServerCommonTranslation(mixed, true));
  assert.equal(live.t("authEmailHeading"), snapshotMutationSentinel);
  assert.equal(createServerCommonTranslation(compact, true).t("authEmailHeading"), base.t("authEmailHeading"));
});

test("application components use the shared Common hook on both server and browser", () => {
  const allowed = new Set(["app/localization/common-translation-context.ts", "app/routes/locale-boundary.tsx"]);
  function visit(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (/\.tsx?$/.test(entry.name) &&
        /from\s+["']react-i18next["']/.test(readFileSync(path, "utf8"))) {
        assert.ok(allowed.has(path.replaceAll("\\", "/")), "Common provider bypassed in " + path);
      }
    }
  }
  visit("app");
});

test("navigation catalogs require an original allowed GET and valid build IDs", () => {
  const he = "he:" + staticCommonBundles.he.bundleVersion;
  const en = "en:" + staticCommonBundles.en.bundleVersion;
  assert.ok(readDataCatalogVersions(he + "," + en));
  assert.equal(readDataCatalogVersions(he + "," + he), null);
  assert.equal(readDataCatalogVersions("he:" + "f".repeat(64)), null);
  for (const path of ["/he/sign-in.data", "/he/_.data", "/ru/categories/help-solutions/_.data"]) {
    const url = "https://example.invalid" + path;
    assert.equal(isCatalogDataRequest(new Request(url)), true);
    assert.equal(isCatalogDataRequest(new Request(url, { method: "POST" })), false);
  }
  for (const path of ["/he/sign-in", "/he/admin.data", "/he/sign-in%2Edata"]) {
    assert.equal(isCatalogDataRequest(new Request("https://example.invalid" + path)), false);
  }
});

test("navigation emits only a complete prepared chain, with no extra source reads", async () => {
  const { ctx, count } = makeDocumentSnapshotTestContext();
  const locale = lc("he");
  const he = "he:" + staticCommonBundles.he.bundleVersion;
  const en = "en:" + staticCommonBundles.en.bundleVersion;
  const full = await commonTranslationDataSnapshot(ctx, locale, readDataCatalogVersions(en)!);
  assert.ok(full.resourcesByLocale.he?.common);
  assert.equal(full, await commonTranslationSnapshot(ctx, locale));
  const compact = await commonTranslationDataSnapshot(ctx, locale, readDataCatalogVersions(he + "," + en)!);
  assert.deepEqual(restoreDocumentCatalogs(compact), full.resourcesByLocale);
  assert.equal(compact.resourcesByLocale.he?.common, undefined);
  assert.deepEqual(count, { read: 1, approved: 1 });

  const live = makeDocumentSnapshotTestContext().ctx;
  const persisted = { ...staticCommonBundles.he, resources: { ...staticCommonBundles.he.resources } };
  live.set(uiTranslationStoreContext, { read: async tag => tag === "he" ? persisted : undefined, readApproved: async () => [] });
  const fallback = await commonTranslationDataSnapshot(live, locale, readDataCatalogVersions(he + "," + en)!);
  assert.equal(fallback.resourcesByLocale.he?.common, persisted.resources);
  assert.ok(fallback.resourcesByLocale.en?.common);
});
