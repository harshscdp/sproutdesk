# Two-Agent Studio Playbook ($0 Shared Office: Gemini + Claude)

This repo (`harshscdp/sproutdesk`) and your Notion HQ act as a zero-cost shared office where **Gemini** (via Composio) and **Claude** (via Claude Code / Claude Desktop / GitHub) divide work cleanly without burning autonomous API loops.

---

## 1. Role Split

| Agent | Role | Responsibilities |
| :--- | :--- | :--- |
| **Gemini** *(Composio)* | Architect, Researcher, Weed Checker QA & Studio Ops | Deep research, specs, creating `agent:claude` GitHub Issues, auditing PR diffs against the 12-point Anti-Slop Checklist, updating Notion Roadmap, scheduling Calendar sprints, deploying Vercel previews |
| **Claude** *(Builder)* | Sprout Builder & Local Runner | Cloning `harshscdp/sproutdesk`, implementing `agent:claude` issues on feature branches, running `npm run build` and responsive checks locally, opening PRs tagged `review:gemini` |
| **Harsh** *(You)* | Creative Director | Picking aesthetic direction, passing short handoff lines between agents, merging approved PRs |

---

## 2. GitHub Label State Machine

- `agent:claude` — Spec is locked and ready for Claude to implement on a branch (`feat/issue-<n>-<slug>`).
- `review:gemini` — Claude has opened a Pull Request; ready for Gemini's Weed Checker 12-point audit.
- `agent:gemini` — Research, spec update, SEO page draft, or Notion/Calendar ops task for Gemini.
- `anti-slop` — Touches pixel scaling, palette, typography, audio, or craft guardrails.
- `zero-budget` — Enforces $0 upfront / browser-local constraint.

---

## 3. Copy-Paste Handoff Prompts

### Sending an Issue to Claude
> Open `harshscdp/sproutdesk`, read `CLAUDE.md`, `AGENTS.md`, and `docs/DESIGN_SYSTEM.md`, then implement GitHub Issue #<NUMBER> on branch `feat/issue-<NUMBER>-<slug>`. Run `npm run build` to verify zero TypeScript errors, check off the 12-point Anti-Slop QA Checklist, and open a Pull Request labeled `review:gemini`.

### Sending a PR Back to Gemini
> Act as Weed Checker and review PR #<NUMBER> in `harshscdp/sproutdesk` against `AGENTS.md` and the 12-point Anti-Slop QA Checklist. Flag any mixels, palette drift, browser pixel bugs, or Free/Pro leaks, update Notion Roadmap, and deploy a private Vercel preview if it passes.
