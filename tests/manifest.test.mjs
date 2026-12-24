import { strict as assert } from "node:assert";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import test, { describe } from "node:test";
import { fileURLToPath } from "node:url";

import { readBundleManifest } from "../out/manifest.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const RULE_FILES = [
  "build.mdc",
  "code.mdc",
  "dependencies.mdc",
  "docs.mdc",
  "git.mdc",
  "markdown.mdc",
  "reporting.mdc",
  "requirements.mdc",
  "review.mdc",
  "scope.mdc",
  "tests.mdc",
];

async function writeExtensionRoot(manifest) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "airules-manifest-"));
  await fs.mkdir(path.join(dir, "bundled"), { recursive: true });
  await fs.writeFile(path.join(dir, "bundled", "manifest.json"), manifest, "utf8");
  return dir;
}

describe("readBundleManifest (shipped pack)", () => {
  test("PACK-1: loads the topic-based bundled manifest", () => {
    const manifest = readBundleManifest(repoRoot);
    assert.equal(manifest.version, 1);
    assert.deepEqual(manifest.files, RULE_FILES);
  });

  test("BUNDLE-2: manifest lists exactly the rule files present in the bundle", async () => {
    // bundled/ai-rules is the tracked source of truth, so a rule added or
    // removed without regenerating the manifest must fail the suite, not just
    // `npm run verify:bundled`.
    const bundleDir = path.join(repoRoot, "bundled", "ai-rules");
    const onDisk = (await fs.readdir(bundleDir))
      .sort((a, b) => a.localeCompare(b));

    assert.deepEqual(readBundleManifest(repoRoot).files, onDisk);
  });

  test("ships behavior rules as always-on and formatting rules as glob-scoped", async () => {
    // The bundled frontmatter scopes Markdown formatting for consumers that
    // honor it. Installers that strip frontmatter rely on the rule body.
    const GLOB_SCOPED = new Set(["markdown.mdc"]);

    for (const ruleFile of RULE_FILES) {
      const rule = await fs.readFile(
        path.join(repoRoot, "bundled", "ai-rules", ruleFile),
        "utf8"
      );
      if (GLOB_SCOPED.has(ruleFile)) {
        assert.match(rule, /^---\n(?:[^\n]*\n)*globs: "[^"]+"\n(?:[^\n]*\n)*---\n/, ruleFile);
        assert.match(
          rule,
          /^---\n(?:[^\n]*\n)*alwaysApply: false\n(?:[^\n]*\n)*---\n/,
          ruleFile
        );
      } else {
        assert.match(
          rule,
          /^---\n(?:[^\n]*\n)*alwaysApply: true\n(?:[^\n]*\n)*---\n/,
          ruleFile
        );
      }
    }
  });

  test("PACK-15: review.mdc requires explicit review and fix requests and does not authorize commits or pushes", async () => {
    const rule = await fs.readFile(
      path.join(repoRoot, "bundled", "ai-rules", "review.mdc"),
      "utf8"
    );
    assert.match(rule, /only when the user explicitly asks/);
    assert.match(rule, /Flag licensing concerns for review/);
    assert.match(rule, /Fix only on request/);
    assert.match(rule, /A review never authorizes a commit or push/);
  });

  test("BUNDLE-2: ships no placeholder that install-time rendering does not resolve", async () => {
    const { TEST_COMMAND_PLACEHOLDER, renderRuleBody } = await import(
      "../out/testCommand.js"
    );

    for (const ruleFile of RULE_FILES) {
      const rule = await fs.readFile(
        path.join(repoRoot, "bundled", "ai-rules", ruleFile),
        "utf8"
      );
      const unknown = rule
        .replaceAll(TEST_COMMAND_PLACEHOLDER, "")
        .match(/\{\{[^}]*\}\}|<your [^>]*>/g);
      assert.equal(unknown, null, `${ruleFile} ships an unrenderable placeholder`);
      assert.ok(!renderRuleBody(rule, "npm test").includes("{{"), ruleFile);
      assert.ok(!renderRuleBody(rule, null).includes("{{"), ruleFile);
    }
  });
});

describe("readBundleManifest validation", () => {
  test("BUNDLE-5: rejects invalid JSON", async () => {
    const dir = await writeExtensionRoot("{not json");
    try {
      assert.throws(() => readBundleManifest(dir), (error) => {
        assert.match(error.message, /Invalid bundled manifest JSON/);
        assert.ok(error.cause instanceof SyntaxError);
        return true;
      });
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test("BUNDLE-5: rejects a non-object root", async () => {
    const dir = await writeExtensionRoot("null");
    try {
      assert.throws(() => readBundleManifest(dir), /Manifest is not an object/);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test("BUNDLE-5: rejects missing or non-positive version", async () => {
    const dir = await writeExtensionRoot(JSON.stringify({ files: [] }));
    try {
      assert.throws(() => readBundleManifest(dir), /invalid `version`/);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test("BUNDLE-5: rejects a non-array files field", async () => {
    const dir = await writeExtensionRoot(JSON.stringify({ version: 1, files: "nope" }));
    try {
      assert.throws(() => readBundleManifest(dir), /`files` is not an array/);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test("BUNDLE-5: rejects a traversal entry", async () => {
    const dir = await writeExtensionRoot(
      JSON.stringify({ version: 1, files: ["core.mdc", "../escape.mdc"] })
    );
    try {
      assert.throws(() => readBundleManifest(dir), /unsafe entry/);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test("BUNDLE-5: accepts a minimal valid manifest", async () => {
    const dir = await writeExtensionRoot(
      JSON.stringify({ version: 1, files: ["core.mdc"] })
    );
    try {
      const manifest = readBundleManifest(dir);
      assert.deepEqual(manifest, {
        version: 1,
        files: ["core.mdc"],
      });
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});
