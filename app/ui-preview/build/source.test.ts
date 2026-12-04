// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { readPreviewSource } from "./source";

it("records the built checkout, detects changed/untracked source, and ignores disposable outputs", () => {
  const root = mkdtempSync(join(tmpdir(), "preview-source-"));
  const git = (...args: string[]) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  try {
    git("init", "-q");
    git("config", "user.name", "Preview test");
    git("config", "user.email", "preview@example.invalid");
    mkdirSync(join(root, "app", "ui-preview"), { recursive: true });
    writeFileSync(join(root, "app", "route.ts"), "export default 1;");
    git("add", "."); git("commit", "-qm", "fixture");
    const directory = join(root, "app", "ui-preview");
    expect(readPreviewSource(directory)).toEqual({ sourceSha: git("rev-parse", "HEAD"), dirty: false, fixtureSchemaVersion: 1 });
    for (const name of ["dist", "work", "node_modules"]) {
      mkdirSync(join(root, name)); writeFileSync(join(root, name, "scratch"), "output");
    }
    expect(readPreviewSource(directory).dirty).toBe(false);
    writeFileSync(join(root, "app", "new-route.ts"), "export default 2;");
    expect(readPreviewSource(directory).dirty).toBe(true);
    git("add", "app"); git("commit", "-qm", "new route");
    expect(readPreviewSource(directory)).toMatchObject({ sourceSha: git("rev-parse", "HEAD"), dirty: false });
    writeFileSync(join(root, "app", "route.ts"), "export default 3;");
    expect(readPreviewSource(directory).dirty).toBe(true);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
