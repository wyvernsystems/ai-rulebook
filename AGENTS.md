# AGENTS.md

<!-- ai-rulebook:start -->
<!-- Managed by the AI Rulebook extension. Text between the ai-rulebook markers is regenerated on install; toggle rules from the AI Rulebook sidebar instead of editing here. -->

<!-- ai-rulebook:rule build enabled -->

## Development performance

- Keep rebuilds local. Before growing a shared package, check which targets must recompile. Isolate heavy dependencies and optional features.
- Reuse incremental builds and test fixtures. Avoid redundant test binaries. Verify linking when affected.
- For slow builds, measure compile, link and test times separately. Compare typical edit-to-test times before and after splitting packages.

<!-- ai-rulebook:end-rule build -->

<!-- ai-rulebook:rule code enabled -->

## Code

- Reuse existing code. Justify new dependencies and check security, maintenance and compatibility. Enable only necessary features.
- Validate untrusted input, protect secrets and preserve error causes with actionable context.

<!-- ai-rulebook:end-rule code -->

<!-- ai-rulebook:rule dependencies disabled -->
<!-- ai-rulebook:end-rule dependencies -->

<!-- ai-rulebook:rule docs enabled -->

## Docs

- Update affected documentation and add release notes for user-visible changes when a changelog exists.
- Follow existing structure. Keep instructions concise and link to shared information.

<!-- ai-rulebook:end-rule docs -->

<!-- ai-rulebook:rule git enabled -->

## Git

- Inspect the working tree and preserve others' changes.
- Require explicit permission to branch, commit, push or rewrite history.
- Stage only intended changes and inspect the staged diff before committing.

<!-- ai-rulebook:end-rule git -->

<!-- ai-rulebook:rule markdown enabled -->

## Markdown

- Use one H1, consecutive heading levels, hyphen bullets, language-tagged fences, inline code for paths and relative links within the repository.

<!-- ai-rulebook:end-rule markdown -->

<!-- ai-rulebook:rule reporting disabled -->
<!-- ai-rulebook:end-rule reporting -->

<!-- ai-rulebook:rule requirements disabled -->
<!-- ai-rulebook:end-rule requirements -->

<!-- ai-rulebook:rule review enabled -->

## Review

- Review only when the user explicitly asks. Report concrete risks and missing tests by severity with file and line references.
- Flag licensing concerns for review. Fix only on request. A review never authorizes a commit or push.

<!-- ai-rulebook:end-rule review -->

<!-- ai-rulebook:rule scope enabled -->

## Scope

- Make the smallest complete change. Follow project conventions and refactor only where the task benefits.
- Decide routine details independently. Ask about consequential ambiguity or irreversible actions.
- Report unrelated defects separately. Summarize changes and outstanding risks briefly.

<!-- ai-rulebook:end-rule scope -->

<!-- ai-rulebook:rule tests enabled -->

## Tests

- Cover changed behavior and regressions. Iterate with focused checks on affected targets and dependents.
- Run `npm test` for broad or uncertain changes and before release. Include relevant lint and type checks.
- Never weaken checks to pass. Report what ran, failed or remains unverified.

<!-- ai-rulebook:end-rule tests -->
<!-- ai-rulebook:end -->

## Extension development

- Edit rules in `bundled/ai-rules/`. Run `npm run sync-bundled` to regenerate the manifest and standalone copy.
- Preserve workspace notes, rule selections and managed markers. Keep VS Code 1.85 compatibility and avoid runtime dependencies.
- Use `npm run watch` and `node --test tests/<name>.test.mjs` while iterating. Run `npm run lint` and `npm test` for shared changes.
