# Agent Rules (Universal — All AI Agents)

> Applies to **all Agents** (Antigravity, Claude Code, Codex, Cursor, GitHub Copilot, Windsurf, subagents, and automated workflows).

---

## 1. No Comments in Codebase

- **Do NOT write comments** (`//`, `/* ... */`, or `/** JSDoc */`) in any `.js`, `.ts`, `.mjs`, `.cjs`, or `.css` file.
- **Only exception**: Machine-required headers/directives (Userscript `// ==UserScript==` metadata block in built `dist/` output, or `#!/usr/bin/env ...` shebangs).
- Express intent through clear identifiers, small cohesive functions, and descriptive test names.

---

## 2. Sidecar Documentation (`<file>.md`) Instead of Code Comments

Replace code comments and JSDoc with a **sibling Markdown file** placed directly beside the source module or helper (`<name>.js` → `<name>.md`), following the format established in `src/modules/lifecycle/scheduler.md`:

1. `# <Title>` + one-line `> <path> — <summary>` blockquote.
2. `## Flow` with a Mermaid diagram (for stateful or multi-step modules).
3. `## Key Behavior` (concise human-readable bullets).
4. `## Usage` (minimal runnable snippet).
5. `---` followed by a collapsible `<details><summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>` section documenting:
   - **Exports & Constants** (exact signatures & defaults)
   - **State & Invariants**
   - **Execution Rules**
   - **Codebase Coupling** (callers, consumers, tests)

### Scope
- **Required** for every new or refactored module, helper, or shared test utility (`src/`, `scripts/`, `tests/shared/`).
- **Not required** for individual `*.test.js` files (descriptive `describe`/`it`/`test` titles replace comments).

---

## 3. Protected Directories

- **NEVER** create, edit, overwrite, delete, or sync any file inside `greasyfork-release/`. All build outputs target `dist/` only.

---

## 4. Claude Code Only

> Applies only to Claude Code. Other agents (Antigravity, Codex, Cursor, etc.) skip this section.

### Role
- Claude reviews and orchestrates. Antigravity implements fixes unless the user asks Claude to edit code directly.
- Review output goes to Antigravity as a written brief (scratchpad file), each finding tied to a file and function, with a concrete failure scenario and the expected fix.

### Delegating to Antigravity (Orca)
- New session: `orca agent launch --agent antigravity --model gemini-4-neon --effort medium --worktree <id> --prompt "<brief>" --json`.
- Existing session: `orca agent send <orcaSessionId> "<brief>" --json`. Never start a second session that edits the same files.
- Every brief restates: follow `AGENTS.md`, update sibling `.md` sidecars, never touch `greasyfork-release/`, keep `bun test` green, add tests for behavior fixes, do not commit, report fixed/skipped per item.

### Review Checklist
- **Per-tick cost**: `innerHTML` / `textContent` serialization, repeated `querySelectorAll` per post, doc-wide scans, `JSON.stringify` in hot paths.
- **Cache correctness**: invalidation on DOM change, attribute-only changes, settings changes, SPA navigation; no module-global hidden state shared across cleaners; per-pass caches reset in every cleaner that uses them.
- **MutationObserver**: `attributeFilter` scope (namespaced attributes never fire), noisy attributes (`style`) causing full passes, observers disconnected on reset.
- **Dead code**: exports with zero `src/` callers, thin alias wrappers, unused params.
- **Tests**: flag tests rewritten to fit a behavior change instead of guarding the old behavior; semantic changes need explicit sign-off.
- **Compliance**: sections 1–3 of this file.

### Verification
- Run `bun test` before reporting; quote pass/fail counts.
- Read the actual diff (`git diff main...HEAD` for branch, `git diff` for working tree) instead of trusting an agent's summary.

### Permissions & Scope
- Full tool permission is granted for this project only (`.claude/settings.local.json`). Do not write outside the project directory except the session scratchpad.
- Do not commit, push, or open PRs unless the user asks.
