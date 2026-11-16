# Architecture Steering

## Core Principle: Pure Generic Engine
`packages/bones-engine` MUST contain ZERO application-specific logic, story data, or narrative assets.

- **Engine Responsibility (`packages/bones-engine`)**:
  - Declarative state machine managing `Step`, `Choice`, `Timer`, `Evidence`, and `Outcome`.
  - Semantic event dispatcher and announcement queue manager.
  - ARIA Live Region bridge and audio routing contracts.
  - Keyboard input dispatcher with remappable actions (`Repeat`, `Pause`, `Select`, `Navigate`).
  - Strict lifecycle contracts with invariant hooks.

- **Application Responsibility (`apps/echo-manor`, `apps/bone-orchard`)**:
  - Narrative scripts, room graphs, choice trees, and puzzle mechanics.
  - Audio asset synthesis / Web Audio sound synthesis definitions.
  - Concrete DOM mounting and styling (theme, visualizer, high contrast styling).
  - App-specific state hooks.

## Invariant Enforcement
1. No references to "manor", "key", "door", "orchard", or narrative entities within `packages/bones-engine`.
2. All state transitions flow through pure action dispatches: `(state, action) => StateTransitionResult`.
3. Property-based tests in `tests/properties/` verify engine invariants mathematically using `fast-check`.
4. Automated accessibility auditing in `tests/accessibility/` runs Playwright with `axe-core`.
