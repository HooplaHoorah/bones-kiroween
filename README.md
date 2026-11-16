# BONES — Kiroween 2026

BONES is an open-source, accessibility-first horror game engine and showcase built for the Kiroween 2026 hackathon (DevPost, Category: **Skeleton Crew**).

## Pre-existing code
None. Built completely from scratch for Kiroween 2026.

## Structure
- `.kiro/`: Kiro specifications, steering rules, hooks, and MCP server configuration.
- `packages/bones-engine`: Pure generic game engine (state machine, announcements, keyboard navigation, audio dispatch contracts).
- `apps/echo-manor`: Audio-first gothic horror escape room experience.
- `apps/bone-orchard`: Auditory rhythm and pattern matching horror game.
- `tests/properties`: Property-based invariant tests powered by fast-check.
- `tests/accessibility`: Automated accessibility tests powered by Playwright and axe-core.

## Accessibility Contracts
1. Complete semantic announcements for every state transition via ARIA live regions.
2. Full keyboard operability; zero mouse requirement.
3. Explicit non-spatial spoken/text alternatives for spatial and directional cues.
4. Interrupt-safe audio routing, ducked sound effects, no focus traps, and state recovery hotkeys.
5. Synchronized high-contrast captions and persistent event log.

## Quick Start
```bash
npm install
npm test
npm run dev
```

## License
MIT
