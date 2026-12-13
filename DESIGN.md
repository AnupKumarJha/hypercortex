# HyperCortex — Design System Specification (`DESIGN.md`)

> Single source of truth for the flagship HyperCortex web platform (`web/index.html`, `web/landing.css`, `web/landing.js`).

## 1. Discovery & Strategic Positioning

- **Artifact Type:** Developer-Infrastructure Flagship Launch Site + Live Interactive Sandboxes (Notion-to-HyperCortex Compiler, Memory Firewall Simulator, Live HTTP MCP Probe, CFO ROI Calculator, 2-Step Durable Waitlist).
- **Audience:** Staff/Principal Engineers, AI-native Founders, Fortune 500 CISOs/CTOs, and Tier-1 Infrastructure VCs evaluating HyperCortex in the first 15 seconds.
- **Category Frame:** *"Notion was built for humans. HyperCortex is the deterministic Memory OS for AI Agents."* — **Git for Enterprise Agent Memory.**
- **Brand Adjectives:** `Architectural` · `Deterministic` · `Surgical` · `Auditable` · `Zero-Slop`
- **Aesthetic Essence:** *Archival Systems Monograph meets Obsidian Cinema Stage.*
- **Primary Conversions:**
  1. Immediate 3-second interactive proof (1-click 15ms Notion Dump Compiler + Live Memory Firewall Simulator + Live Studio `/studio`).
  2. High-signal 2-step Free Cloud & Enterprise VPC Waitlist capture (`POST /api/waitlist`) with Linear-style referral loop.

## 2. Signature Moves

1. **Dual-Stage Material Contrast:** Tactile Warm Alabaster/Bone reading planes (`#FCFBF9` / `#F5F2EB`) paired intentionally against two genuine dark architectural cinema stages backed by physical lighting plates (`/media/plates/plate-obsidian-stage.jpg` behind the Cinema Film Theatre and `/media/plates/plate-emerald-horizon.jpg` behind the CISO ZDR Enterprise Control Plane).
2. **Try-in-3-Seconds Live Notion-to-HyperCortex Compiler:** Visitors click 1 sample (or paste their own messy Notion Markdown) and watch a 12,323-token dump compile in ~13ms into a `<600`-token L0 Core RAM + Bi-Temporal Fact Graph with auto-superseded conflicts, downloadable JSON vault, and 1-click X compression proof share.
3. **CFO-Proof Dynamic ROI Calculator:** Cache-adjusted 2026 model-rate calculator (`Claude Opus $4/M`, `Sonnet $2/M`, `GPT-5 $1.25/M`) that dynamically unlocks an Enterprise VPC Design Partner fast-track CTA when `>=35` engineers or `>=$50k/yr` wasted token burn is projected.

## 3. Typography System

- **Display Face:** `Plus Jakarta Sans` (Weights `600`, `700`, `800`; optical tracking `-0.02em` max — never crushed; strictly avoids Inter/Roboto/system-ui as primary display).
- **Body Face:** `DM Sans` (Weights `400`, `500`, `600`; distinct from display face for clean hierarchy and editorial legibility).
- **Selective Editorial Accent:** `Instrument Serif` italic (used sparingly on 2-word conceptual pivots like *Memory OS*, never blown up as a full-sentence startup-hero cliché).
- **Technical / Data Face:** `JetBrains Mono` (`font-variant-numeric: tabular-nums` enforced on every metric, token count, table figure, latency, and queue position).
- **Modular Scale (Base `15px`, ratio `1.25`):**
  - Caption / Dense Table: `12px` (hard floor `11.5px`)
  - Interactive Controls / Links: `14px`–`15px`
  - Body Lead: `17px`–`18px`
  - Section H2: `clamp(26px, 3vw, 36px)`
  - Hero H1: `clamp(36px, 4.6vw, 54px)`

## 4. OKLCH Color Tokens (60 / 30 / 10 Distribution)

Zero purple/indigo/violet AI-slop gradients (`OKLCH H 260–320` explicitly excluded).

| Role | Light Editorial Token (OKLCH) | Dark Stage Token (OKLCH) | Purpose |
| --- | --- | --- | --- |
| Primary Canvas (`--bg`) | `oklch(0.992 0.003 95)` | `oklch(0.125 0.008 250)` | Archival alabaster / Obsidian carbon |
| Elevated Surface (`--surface`) | `oklch(0.964 0.006 90)` | `oklch(0.172 0.009 250)` | Structural bands, cards, inputs |
| Inset Control (`--inset`) | `oklch(0.938 0.007 88)` | `oklch(0.105 0.008 250)` | Textareas, code wells, inputs |
| Primary Ink (`--ink`) | `oklch(0.185 0.008 75)` | `oklch(0.955 0.005 90)` | Headlines, primary values |
| Secondary Ink (`--ink-2`) | `oklch(0.41 0.008 75)` | `oklch(0.75 0.008 90)` | Body prose, descriptions |
| Tertiary Ink (`--ink-3`) | `oklch(0.55 0.008 75)` | `oklch(0.58 0.008 90)` | Labels, metadata |
| Hairline Border (`--border`) | `oklch(0.2 0.008 75 / 0.11)` | `oklch(0.98 0.005 90 / 0.12)` | Crisp defined edges (zero stacked drop shadows) |
| Primary Action (`--accent`) | `oklch(0.52 0.165 245)` | `oklch(0.68 0.14 245)` | Precision Cobalt primary buttons & focus |
| Verified / Pass (`--emerald`) | `oklch(0.51 0.14 158)` | `oklch(0.74 0.15 158)` | 627 tok, 0 conflicts, CAUGHT, ZDR |
| Choked / Block (`--vermilion`) | `oklch(0.54 0.20 26)` | `oklch(0.68 0.19 26)` | 12k tok CHOKED, MISSED, injection blocks |
| Superseded (`--amber`) | `oklch(0.57 0.15 68)` | `oklch(0.76 0.14 70)` | Bi-temporal `SUPERSEDED` history & warnings |

## 5. Layout, Spacing, Radii & Motion Rules

- **Base Grid:** `4px` base unit (`8 / 12 / 16 / 24 / 32 / 48 / 80` rhythmic progression — tight within groups, generous between major sections).
- **Radius Discipline:** Max two radii: `--r-sm: 6px` (buttons, inputs, pills) and `--r-md: 12px` (panels, cinema frame, interactive sandboxes). No `24px+` blob rounding.
- **Depth Strategy:** Strictly **defined 1px hairline edges** + subtle tonal surface stepping (NEVER hairline border + wide diffuse drop shadow on the same element).
- **Zero Horizontal Overflow:** All multi-column CSS grids use `minmax(0, ...)` and `min-width: 0` on children; verified at `1440×900` desktop and `390×844` mobile.
- **Motion:** Purposeful `<200ms` `cubic-bezier(0.23, 1, 0.32, 1)` transitions on `transform` and `opacity` only; zero decorative status pulses or layout animations; `prefers-reduced-motion` replaces motion with instant/opacity states.
- **Accessibility (WCAG 2.2 AA):** Visible `box-shadow` focus rings on every control, explicit `<label for="...">` on every form field, `>=40px` touch targets on primary actions, grayscale-readable status tags (symbols + labels, never color alone).

## 6. Slop Self-Audit Record (Phase 7)

- **Color Audit:** PASS — Zero purple/indigo gradients, zero gradient headline text, zero glowing dark-mode shadows, OKLCH token palette anchored on physical studio plates.
- **Typography Audit:** PASS — Distinct `Plus Jakarta Sans` (display) + `DM Sans` (body) + `JetBrains Mono` (data/code) + restrained `Instrument Serif` accent; zero Inter/Roboto/system-ui primary.
- **Structure Audit:** PASS — Editorial telemetry rail, full-bleed dark cinema theater, live Notion compiler workbench, split-screen firewall simulator, dark ZDR CISO/ROI control plane, honest 10-axis table, MCP live probe, 4-tier pricing + 2-step referral waitlist. Zero nested-card slop or side-tab accent borders.
- **Changelog:** `v2.0 (Phase 7)` — Full category-leader flagship redesign with live Notion Importer, CFO ROI Calculator, CISO ZDR stage, dual video cuts, and durable 2-step Waitlist.
