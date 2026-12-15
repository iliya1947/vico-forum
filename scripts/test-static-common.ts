import assert from "node:assert/strict";
import { test } from "node:test";
import { compileExactLocaleNamespaceBundle } from "../app/localization/bundles";
import { manualTranslationPacks } from "../app/localization/manual-packs";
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
