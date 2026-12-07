/** Fail before database test modules can create a client or execute fixture DDL.
 * Query options are deliberately unsupported: pg gives those options precedence
 * over URL components, so validating a different URL view is not a target guard.
 * A loopback *_test name is still not proof that its contents are disposable;
 * the runner must provision a dedicated database for this suite.
 */
export function disposableDatabaseUrl(value: string | undefined): string {
  const invalid = () => new Error("DATABASE_URL must identify a dedicated loopback *_test database without query options");
  if (!value) throw invalid();
  let url: URL;
  try { url = new URL(value); } catch { throw invalid(); }
  if (!(["postgres:", "postgresql:"] as const).some((protocol) => protocol === url.protocol)
    || !["127.0.0.1", "localhost"].includes(url.hostname)
    || !/^\/[A-Za-z0-9_]+_test$/.test(url.pathname)
    || url.search !== "" || url.hash !== "") {
    throw invalid();
  }
  // Make the port explicit rather than inheriting unrelated ambient PGPORT.
  url.port ||= "5432";
  return url.toString();
}
