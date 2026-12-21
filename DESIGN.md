---
name: EARTH//LIVE Design System
inspired_by: Raycast + Linear + Vercel (awesome-design-md)
---

# EARTH//LIVE — Design Specification

## 1. Visual Identity & Anti-Slop Rules
- **Mode**: Continuous tactical obsidian dark mode (`#07080a` canvas, `#0c0f16` elevated panels).
- **Surfaces**: Translucent dark telemetry glass (`rgba(11, 14, 20, 0.82)` with `backdrop-filter: blur(20px)`), crisp `1px solid rgba(255, 255, 255, 0.08)` borders, subtle top edge highlight `rgba(255, 255, 255, 0.14)`, mouse-following radial border spotlight.
- **No AI Slop**: Zero sparkle badges, zero generic gradient headlines, zero placeholder metrics, zero cliché marketing copy. Every label reports concrete telemetry or real data.

## 2. Color Tokens
- `canvas`: `#07080a`
- `surface`: `rgba(12, 15, 22, 0.84)`
- `surface-hover`: `rgba(22, 27, 38, 0.90)`
- `hairline`: `rgba(255, 255, 255, 0.08)`
- `hairline-strong`: `rgba(255, 255, 255, 0.16)`
- `ink`: `#f4f4f6`
- `body`: `#c4c7d0`
- `muted`: `#7d8596`
- **Layer Semantic Accents**:
  - `news`: `#57c1ff` (Electric Cyan)
  - `radio`: `#59d499` (Signal Emerald)
  - `weather`: `#ffc533` (Solar Amber)
  - `disasters`: `#ff6161` (Seismic Crimson)
  - `pulse`: `#a78bfa` (Orbital Violet)

## 3. Typography
- **UI Sans**: `'Inter', system-ui, -apple-system, sans-serif` with `font-feature-settings: "calt", "kern", "liga", "ss03"`.
- **Telemetry Mono**: `'JetBrains Mono', ui-monospace, monospace` for coordinates, timestamps, seismic magnitudes, frequencies, temperatures, and counts.

## 4. Motion Rules (Emil Kowalski + GSAP)
- `--ease-out`: `cubic-bezier(0.23, 1, 0.32, 1)`
- `--ease-drawer`: `cubic-bezier(0.32, 0.72, 0, 1)`
- Tactile button press: `transform: scale(0.97)` on `:active` (120ms).
- Keyboard-triggered `Ctrl+K` Command Search opens immediately with zero sluggish delay.
- GSAP `useGSAP()` handles HUD entrance choreography and smooth Three.js camera fly-to transitions.
