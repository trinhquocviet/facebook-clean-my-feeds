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
