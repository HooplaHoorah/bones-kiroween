# Product Steering

## Mission & Vision
**BONES** is an open-source, accessibility-first horror game engine and showcase designed for the Kiroween 2026 DevPost hackathon (Skeleton Crew category). It transforms accessibility rules into hard, verifiable software contracts tested via property-based testing and screen reader compliance.

## Applications
1. **Echo Manor (`apps/echo-manor/`)**:
   - An audio-driven, narrative horror escape experience.
   - Gameplay: Navigate haunted rooms through spatial soundscapes, spoken descriptions, and high-stakes choices.
   - Scope: 3 rooms, 1 puzzle, 2 choices, 2 endings. Playable in 3–5 minutes.
   - Nov 18 Spike: Single-room vertical slice (room description, left-panned glinting key with spoken direction, key pickup, door unlock, escape announcement).

2. **Bone Orchard (`apps/bone-orchard/`)**:
   - An auditory memory and rhythm challenge.
   - Gameplay: Hear bone-rattle rhythm patterns, reproduce them using keyboard keys.
   - Scope: 3 escalating pattern sequences, replay feature, ending. Playable in 3–5 minutes.

## Target Audience & Honesty Guidelines
- Primary Audience: Blind and low-vision players navigating via NVDA, JAWS, or VoiceOver with full keyboard control.
- Secondary Audience: Sighted players and hackathon judges reviewing synchronized captions, event logs, and audio visualizer.
- Strict Honesty: Never claim blind user testing unless conducted with external participants. Note that while captions provide narrative access, audio rhythm gameplay in Bone Orchard inherently requires hearing.
