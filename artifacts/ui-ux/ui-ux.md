# Simulasi Operating Profit Air Conditioner: konteks untuk coding agent

Diekspor dari DesainPakeAI pada 2026-11-19T06:02:41.263Z (revisi `sha256-42eb5a85dd6041cb`, runtime `react-jsx@1`).
Dokumen ini read-only dan selalu berisi versi terbaru project saat dibuka.

## Cara memakai

1. Baca PRD dan konteks produk untuk memahami apa yang dibangun dan aturannya.
2. Ikuti design system untuk warna, tipografi, spacing dan komponen.
3. Pakai source prototype sebagai acuan tampilan dan perilaku tiap halaman; sesuaikan ke stack project kamu.

## Design system (DESIGN.md)

---
version: alpha.2
name: Record Grid
description: A light data-workspace foundation with cool neutrals, precise record selection, and fast directional micro-motion.
colors:
  primary: "#202124"
  primary-hover: "#383E47"
  primary-active: "#505967"
  on-primary: "#F3F4F6"
  canvas: "#FFFFFF"
  surface: "#FFFFFF"
  surface-muted: "#FAFAFB"
  surface-subtle: "#F3F4F6"
  surface-active: "#EDEFF3"
  text: "#1C1D1F"
  text-soft: "#2E3238"
  text-muted: "#505967"
  text-caption: "#697382"
  border: "#E4E7EC"
  border-strong: "#CAD0D9"
  focus-ring: "#266DF0"
  focus-halo: "#266DF04D"
  accent: "#266DF0"
  accent-soft: "#E8F0FF"
  selection: "#CAD0D980"
  selection-text: "#1C1D1F"
  positive: "#0FC27B"
  warning: "#DBA601"
  danger: "#F65351"
  positive-text: "#0A8654"
  warning-text: "#946F04"
  positive-soft: "#E8F8F0"
  warning-soft: "#FDF6E3"
  danger-text: "#C0392B"
  danger-soft: "#FDECEC"
  navy: "#0A2A5C"
  navy-raised: "#12366F"
  navy-border: "#1F4C8E"
  on-navy-muted: "#A9BEDC"
  canvas-muted: "#F3F5F9"
typography:
  display:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 56px
    fontWeight: 600
    lineHeight: 60px
    letterSpacing: -0.84px
  heading-lg:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 41px
    fontWeight: 600
    lineHeight: 49px
    letterSpacing: -0.32px
  heading-md:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 30px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.32px
  heading-sm:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 22px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 18px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: -0.18px
  body-md:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: -0.16px
  body-sm:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: -0.07px
  label-sm:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  data-sm:
    fontFamily: 'ui-monospace, monospace'
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
spacing:
  space-2: 2px
  space-4: 4px
  space-8: 8px
  space-12: 12px
  space-16: 16px
  space-24: 24px
  space-32: 32px
  space-48: 48px
  space-80: 80px
rounded:
  control-sm: 8px
  control: 10px
  button: 12px
  card: 16px
  panel: 20px
  pill: 9999px
components:
  page:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
  primary-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    borderColor: "{colors.text-muted}"
    borderWidth: 1px
    typography: "{typography.body-md}"
    rounded: "{rounded.button}"
    padding: "{spacing.space-12} {spacing.space-16}"
  outline-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-soft}"
    borderColor: "{colors.border-strong}"
    borderWidth: 1px
    typography: "{typography.body-md}"
    rounded: "{rounded.button}"
    padding: "{spacing.space-12} {spacing.space-16}"
  ghost-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-soft}"
    borderColor: "{colors.surface}"
    borderWidth: 1px
    typography: "{typography.body-sm}"
    rounded: "{rounded.control-sm}"
    padding: "{spacing.space-8} {spacing.space-12}"
  record-grid:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    rounded: "{rounded.card}"
    padding: "{spacing.space-4}"
  record-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-soft}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    typography: "{typography.body-sm}"
    rounded: "{rounded.control-sm}"
    padding: "{spacing.space-8} {spacing.space-12}"
  context-panel:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    rounded: "{rounded.card}"
    padding: "{spacing.space-16}"
  attribute-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-soft}"
    borderColor: "{colors.border-strong}"
    borderWidth: 1px
    typography: "{typography.body-sm}"
    rounded: "{rounded.control}"
    padding: "{spacing.space-8} {spacing.space-12}"
  workflow-node:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    borderColor: "{colors.border-strong}"
    borderWidth: 1px
    rounded: "{rounded.card}"
    padding: "{spacing.space-16}"
  metric-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    rounded: "{rounded.card}"
    padding: "{spacing.space-16}"
  search-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    borderColor: "{colors.border-strong}"
    borderWidth: 1px
    typography: "{typography.body-sm}"
    rounded: "{rounded.control}"
    padding: "{spacing.space-8} {spacing.space-12}"
  selection-band:
    backgroundColor: "{colors.selection}"
    textColor: "{colors.selection-text}"
    borderColor: "{colors.border-strong}"
    borderWidth: 1px
    rounded: "{rounded.control-sm}"
    padding: "{spacing.space-4} {spacing.space-8}"
  status-badge:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.text-soft}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    typography: "{typography.label-sm}"
    rounded: "{rounded.pill}"
    padding: "{spacing.space-4} {spacing.space-8}"
  icon-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-muted}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    rounded: "{rounded.control-sm}"
    padding: "{spacing.space-8}"
  data-chip:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.text-muted}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    typography: "{typography.label-sm}"
    rounded: "{rounded.control-sm}"
    padding: "{spacing.space-4} {spacing.space-8}"
  alert-banner:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.text}"
    borderColor: "{colors.accent}"
    borderWidth: 1px
    typography: "{typography.body-sm}"
    rounded: "{rounded.control}"
    padding: "{spacing.space-12} {spacing.space-16}"
---

### Overview

Record Grid is a light foundation for data-rich SaaS products: operations consoles, applicant trackers, incident desks, inventory systems, research repositories, and account workspaces. It is grounded in a fresh Context.dev extraction of https://attio.com/ on 2026-08-28. The same exact URL was requested in the required order: Styleguide, Scrape HTML, then Screenshot.

Styleguide classified the page as dark because its normalized sample emphasized the black announcement region and dark controls. It reported Background #121212, Text #CAD0D9, Accent #FFFFFF, Inter Display headings, 12px buttons, 19px cards, and layered soft shadows. The fresh Scrape HTML and Screenshot showed that the actual rendered main viewport is light: white canvas, Ink #1C1D1F, cool-neutral strokes, dark primary actions, blue focus, and a readable data workspace. This documented conflict is resolved in favor of the fresh exact-URL HTML and Screenshot for page mode, while retained Styleguide values still inform dark inset surfaces and component geometry.

The concrete product point of view is an adaptable record workspace where people scan structured data, select one entity, edit attributes, and act without losing context. The signature device is Record Trace: a one-pixel focus path that begins at a selected row or cell and continues into the context panel, current attribute, and primary action. It encodes selection and relationship instead of decorating empty space. The deliberate aesthetic risk is treating the extracted translucent text selection as a system-wide read-focus language while reserving solid blue for keyboard focus and committed action.

### Curation record

**Retained.** The verified cool white ladder, Ink text, 12px buttons, restrained rounded product chrome, one-pixel edges, Inter typography, blue focus signal, translucent selection fill, readable record surfaces, subtle primary-button sheen, and asymmetric interaction timing are retained.

**Translated.** Attio's CRM records become Record Grid, a product-neutral grammar for any entity with attributes, ownership, state, related activity, and next actions. CRM tables, workflow demos, and reporting surfaces are translated into record rows, context panels, attribute fields, workflow nodes, metric cards, selection bands, and directional traces that can compose unrelated products.

**Excluded.** Attio's name, logo, copy, customer identities, CRM object names, AI-agent claims, exact navigation, application screenshots, sales pipeline, branded illustrations, and hosted Inter Display files are excluded from generated pages. Attio's official brand kit explicitly provides its logomark for third-party reference; the untouched black SVG is therefore used only in the catalog provenance badge and identity row, never as a reusable foundation asset.

### Colors

**Colour as text.** `positive`, `warning` are fills: use them for backgrounds, markers and borders, never as text on canvas or surface. For text, links or numbers in that colour family use `positive-text`, `warning-text`, which meet 4.5:1 on canvas and surface.

**Accessibility corrections (alpha.2).** These are deliberate derivations, not observed source values: `text-caption` #6F7988 to #697382 (4.22:1 to 4.60:1, text at least 4.5). Hue is kept; only lightness moved. Values quoted elsewhere in this document remain the observed evidence.

Scrape HTML established the light semantic system: Canvas #FFFFFF, Surface Muted #FAFAFB, Surface Subtle #F3F4F6, Surface Active #EDEFF3, Text #1C1D1F, Text Soft #2E3238, Text Muted #505967, Border #E4E7EC, and Border Strong #CAD0D9. Accent #266DF0 is the observed blue-500; the source focus halo is #266DF04D. This foundation uses opaque #266DF0 for the visible focus-ring core and keeps the observed alpha value as a surrounding halo, a deliberate accessibility normalization rather than a claimed source substitution.

The CSS explicitly defines text selection background #CAD0D980, also expressed as a 50 percent mix of white-800 with transparency. Its color declaration references an unresolved --text-secondary variable in the extracted current bundles, so the browser falls back to inherited text. Record Grid therefore documents Selection Text #1C1D1F as a deliberate resolved fallback, not as a separately observed selection color.

Positive #0FC27B, Warning #DBA601, and Danger #F65351 come from the scraped palette. State must pair color with label, icon, shape, or position. Blue remains focus and action; status colors may not become decorative section fills.

### Gradient policy

A real component gradient was observed: primary buttons use radial-gradient(at center -10%, from 0%, to 100%) with registered color properties so the sheen can animate between states. In light mode the base is Black 200 to Black 200; hover changes from Black 600 to Black 200, and active resolves to Black 500. The runtime exposes only this verified button-sheen gradient. It is not permission to add gradient heroes, gradient text, auroras, or rainbow surfaces.

Other extracted gradients serve product illustrations, masks, media fades, charts, or page-specific artwork. They are recorded as source evidence but deliberately not promoted into this general foundation.

### Typography and font licensing

Styleguide reported Inter Display at 56/600/60 with -0.84px tracking for h1, 41/600/49 for h2, 30/600/38 for h3, and Inter 22/600/26 for h4. Scrape HTML confirmed an Inter-based product scale from 12px labels through 64px display text plus JetBrains Mono references for technical material.

Inter is distributed under SIL OFL-1.1 and already exists as a self-hosted preview font in this repository. It replaces the hosted Inter Display cuts for both display and UI; those Attio-hosted files are evidence only and are not copied or hotlinked. System monospace is used for identifiers and aligned values, so this foundation adds no unverified font asset or dependency.

### Layout and continuity

Use a centered 1280px working column. Marketing opens with one direct thesis, short explanatory copy, two actions, and a full-width product proof that remains legible. Product UI uses a 220–260px navigation rail, a flexible record grid, and an optional 320px context panel. The same cool neutrals, Inter scale, 8–20px radii, one-pixel edges, and directional state motion must connect landing page and dashboard.

Record Trace starts at the selected row or attribute and ends at the contextual action or detail. It may turn at right angles and use a small active node, but it cannot become a decorative full-page grid. Below 960px, move the context panel after the selected record. Below 720px, collapse navigation into a labelled drawer, keep important row labels visible, and turn secondary columns into stacked key/value pairs.

### Interaction and selection

The extracted primary button transitions color, border, and registered gradient colors for 300ms with cubic-bezier(.2, 0, 0, 1) at rest. Hover and active shorten to 50ms, making response immediate while release stays calm. Base is #202124; hover fallback is #383E47 with a radial #505967-to-#202124 sheen; active is #505967. Text moves from #F3F4F6 to #FFFFFF. Outline controls keep white surfaces, strengthen their border from #CAD0D9 toward #6F7988 on hover, and use #F3F4F6 with #383E47 border when active. Ghost controls use #F3F4F6 on hover and #EDEFF3 on active.

Directional affordances may translate 1px on hover or active. Record Trace uses 240ms in, 200ms out, cubic-bezier(.33, 1, .68, 1), with optional 10ms stagger for meaningful connected ticks. Avoid scale animation on routine buttons. Focus-visible uses a solid blue core plus the extracted translucent halo. Disabled controls remove pointer behavior and use explicit disabled text, not opacity alone.

The global ::selection state uses #CAD0D980 behind inherited Ink text. Apply the same selection rule to editable and reading surfaces, but do not use it as a substitute for selected-row state or keyboard focus. Reduced motion renders traces and directional icons in their final position, removes stagger, and caps nonessential transitions at effectively zero duration.

### Component coverage inventory

**Major surfaces observed.** Announcement and navigation bars, typographic hero, readable application proof, record/table regions, workflow and automation surfaces, reporting regions, customer evidence, capability sections, changelog cards, final action, and footer were present in the fresh HTML or Screenshot.

**Micro-components observed.** Primary, outline, and ghost buttons; link arrows; icon buttons; record rows; search and command inputs; tabs; filters; keycaps; status dots and badges; avatars and entity marks; checkboxes and radio controls; dividers; metric values; date controls; selection styling; focus-visible rings; and directional line/tick animations were evidenced.

**Not observed as signature components.** Pagination, loading skeletons, empty states, destructive confirmation dialogs, visible tooltips, and toasts were not established as signature components in the captured viewport. Global library CSS alone is insufficient evidence; use generic accessible behavior for these cases rather than claiming an Attio-derived style.

### Component contract

YAML recipes are visual specifications, not registered source components. They use semantic references and do not duplicate literal gradients or brand assets. Component prompts own anatomy, slots, variants, states, interaction, responsiveness, composition, and anti-copy boundaries. Agents must not create or register reusable components unless the user explicitly requests component implementation.

Record Grid slots are schema controls, columns, rows, selection, bulk actions, view state, and context. Record row slots are identity, primary field, attributes, owner, state, activity, and actions. Context panel slots are identity, attribute groups, related activity, owner, status, and next action. Workflow node slots are trigger, operation, conditions, result, status, ports, and actions.

### Component prompts

#### Navigation frame

"Create a light navigation frame with product identity, workspace scope, two to six destinations, quick action, search, and account controls. Use cool white surfaces, one-pixel edges, 8–12px controls, and visible blue focus. Destinations must be configurable; do not reproduce Attio's logo, labels, or exact sidebar. Combine it with a record grid or reporting workbench."

#### Product-proof hero

"Create a semibold Inter thesis, concise supporting copy, one primary and one outline action, and a legible product workflow. The proof must show real entities, attributes, ownership, state, and one next action. Preserve the restrained neutral hierarchy and do not copy Attio's agentic-revenue copy, customer names, CRM data, or screenshot composition."

#### Record Grid

"Create a responsive Record Grid with configurable schema controls, columns, records, selection, bulk actions, view state, and context handoff. Support compact and comfortable density, sorting, filtering, single and multi-selection, keyboard navigation, loading, empty, warning, and error states. Combine record rows, selection bands, attribute fields, status badges, and context panel without hard-coding CRM nouns."

#### Record row

"Create a record row with identity, primary field, optional attributes, owner, status, recent activity, and action slots. Hover may strengthen the surface or reveal actions in 50ms; focus remains visibly blue; selected state uses a structural indicator plus label, never selection color alone. Support incidents, applicants, assets, grants, content, or accounts without copying Attio columns."

#### Context panel

"Create a context panel with identity, grouped attributes, related activity, owner, status, links, and next actions. Connect it to the selected record through Record Trace. Sections must be optional and collapsible, and the panel must move after the record on narrow screens. Do not reproduce Attio's object detail layout or CRM terminology."

#### Attribute field

"Create an editable attribute field with label, value, type hint, validation, optional source, and edit action. Support text, number, date, person, status, relation, and multi-value variants. Use the extracted selection color for text selection only; use blue focus plus text for editing state. Combine with a context panel or inline grid cell."

#### Workflow canvas

"Create a workflow canvas from product-neutral nodes containing trigger, operation, conditions, result, status, ports, and actions. Record Trace may connect selected nodes with 240ms entry and 200ms exit timing. Include keyboard focus, disabled, running, success, warning, and failure labels. Do not copy Attio workflow names, agents, or exact diagram."

#### Reporting workbench

"Create a reporting workbench with metric cards, labelled series, time and segment controls, comparison state, and a supporting data grid. Use blue only for the active series or focus and scope positive, warning, and danger colors to labelled data. Include loading, no-data, warning, and error guidance without inventing Attio chart styling."

#### Primary and outline actions

"Create primary, outline, and ghost actions with text, optional leading icon, optional directional icon, loading label, disabled reason, and bounded sizes. Primary uses the verified subtle top radial sheen, 300ms resting transition, 50ms hover/active response, and white text. Directional icons may move 1px. Preserve focus-visible and reduced-motion behavior; do not scale routine buttons or copy Attio labels."

#### Selection band

"Create a selection band for selected text ranges, filters, or temporary read focus using the verified #CAD0D980 fill and inherited Ink text. It must expose a textual selection label or count and remain distinct from solid blue keyboard focus and selected-row state. Do not turn the translucent fill into a decorative background."

#### Micro component kit

"Create product-neutral search inputs, icon buttons, tabs, filters, keycaps, status badges, avatars, entity marks, checkboxes, radio controls, dividers, data chips, date controls, and link arrows. Every piece uses semantic tokens, accessible labels, explicit hover/focus/active/disabled states, and composes in at least two parents such as record row, context panel, workflow node, or reporting workbench."

### Cross-product compositions

**Incident operations.** Records represent incidents; attributes hold severity, service, owner, and impact; context shows timeline and responders; Record Trace connects the selected incident to mitigation and resolution actions.

**Applicant tracking.** Records represent candidates; attributes hold role, stage, interviewer, and evidence; context collects interviews and decisions; workflow nodes describe scheduling and review automation.

**Grant portfolio.** Records represent applications; attributes hold program, amount, eligibility, reviewer, and deadline; context collects evidence and decisions; reporting compares allocation and risk.

**Content operations.** Records represent assets; attributes hold channel, owner, status, review date, and campaign; context shows drafts and approvals; workflows route review and publishing.

### Do's and Don'ts

- Do let white, cool neutrals, and Ink own most of the viewport.
- Do reserve solid blue for keyboard focus, active controls, links, and one committed signal.
- Do use the translucent selection fill only for text or temporary read focus.
- Do keep hover response quick and release motion calm.
- Do make Record Trace explain which record, attribute, and action are connected.
- Don't add gradient heroes or gradient text; the verified gradient is button-specific.
- Don't reproduce Attio's logo, copy, CRM objects, customer data, screenshots, or navigation.
- Don't copy or hotlink Attio-hosted Inter Display files.
- Don't use animation to hide latency or make routine controls jump.
- Don't claim global library CSS as evidence for a component absent from the captured page.

## Halaman

| Halaman | Route | File | Layout | Viewport |
| --- | --- | --- | --- | --- |
| Simulasi laba | `/simulasi` | `src/pages/simulasi.page.jsx` | `op-shell` | 1440×960 |

## Source prototype

### `src/styles/tokens.css`

```css
:root {
  color-scheme: light;
  --color-primary: #202124;
  --color-primary-hover: #383e47;
  --color-primary-active: #505967;
  --color-secondary: #ffffff;
  --color-accent: #266df0;
  --color-positive-text: #0a8654;
  --color-warning-text: #946f04;
  --color-on-primary: #f3f4f6;
  --color-on-secondary: #2e3238;
  --color-canvas: #ffffff;
  --color-surface: #ffffff;
  --color-surface-muted: #fafafb;
  --color-surface-subtle: #f3f4f6;
  --color-surface-active: #edeff3;
  --color-text: #1c1d1f;
  --color-text-soft: #2e3238;
  --color-text-muted: #505967;
  --color-text-caption: #697382;
  --color-border: #e4e7ec;
  --color-border-strong: #cad0d9;
  --color-focus-ring: #266df0;
  --color-focus-halo: #266df04d;
  --color-selection: #cad0d980;
  --color-selection-text: #1c1d1f;
  --color-positive: #0fc27b;
  --color-on-positive: #1c1d1f;
  --color-warning: #dba601;
  --color-on-warning: #1c1d1f;
  --color-danger: #f65351;
  --color-on-danger: #1c1d1f;
  --color-button-primary-from: #202124;
  --color-button-primary-to: #202124;
  --color-button-primary-hover-from: #505967;
  --color-button-primary-hover-to: #202124;
  --color-button-primary-active: #505967;
  --gradient-primary-button: radial-gradient(at center -10%, var(--color-button-primary-from) 0%, var(--color-button-primary-to) 100%);
  --font-inter: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-inter);
  --font-body: var(--font-inter);
  --font-sans: var(--font-body);
  --font-mono: ui-monospace, monospace;
  --weight-regular: 400;
  --weight-medium: 500;
  --weight-semibold: 600;
  --weight-bold: 700;
  --text-label-sm: 12px;
  --text-label-md: 14px;
  --text-body-sm: 14px;
  --text-body-md: 16px;
  --text-body-lg: 18px;
  --text-heading-sm: 22px;
  --text-heading-md: 30px;
  --text-heading-lg: 41px;
  --text-display-page: clamp(44px, 5vw, 56px);
  --text-display-hero: clamp(48px, 6vw, 64px);
  --text-data-sm: 12px;
  --leading-label-sm: 1.5;
  --leading-label-md: 1.429;
  --leading-body-sm: 1.429;
  --leading-body-md: 1.375;
  --leading-body-lg: 1.333;
  --leading-heading-sm: 1.182;
  --leading-heading-md: 1.267;
  --leading-heading-lg: 1.195;
  --leading-display-page: 1.071;
  --leading-display-hero: 1;
  --leading-solid: 1;
  --leading-tight: 1.2;
  --leading-normal: 1.5;
  --leading-relaxed: 1.625;
  --tracking-label: 0;
  --tracking-heading: -0.01em;
  --tracking-display: -0.015em;
  --spacing-2: 2px;
  --spacing-4: 4px;
  --spacing-8: 8px;
  --spacing-12: 12px;
  --spacing-16: 16px;
  --spacing-24: 24px;
  --spacing-32: 32px;
  --spacing-48: 48px;
  --spacing-80: 80px;
  --space-1: var(--spacing-4);
  --space-2: var(--spacing-8);
  --space-3: var(--spacing-12);
  --space-4: var(--spacing-16);
  --space-6: var(--spacing-24);
  --space-8: var(--spacing-32);
  --space-12: var(--spacing-48);
  --container-page: 1280px;
  --radius-control-sm: 8px;
  --radius-control: 10px;
  --radius-button: 12px;
  --radius-card: 16px;
  --radius-panel: 20px;
  --radius-pill: 9999px;
  --border-hairline: 1px;
  --shadow-sm: 0 2px 6px rgb(28 40 64 / 6%);
  --shadow-md: 0 8px 16px -4px rgb(0 0 0 / 4%);
  --shadow-lg: 0 16px 32px -8px rgb(0 0 0 / 5%);
  --duration-control-rest: 300ms;
  --duration-control-hover: 50ms;
  --duration-trace-in: 240ms;
  --duration-trace-out: 200ms;
  --duration-stagger: 10ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-out-cubic: cubic-bezier(0.33, 1, 0.68, 1);
  --color-positive-soft: #E8F8F0;
  --color-warning-soft: #FDF6E3;
  --color-danger-text: #C0392B;
  --color-danger-soft: #FDECEC;
  --color-navy: #0A2A5C;
  --color-navy-raised: #12366F;
  --color-navy-border: #1F4C8E;
  --color-on-navy-muted: #A9BEDC;
  --color-canvas-muted: #F3F5F9;
}

html {
  background: var(--color-canvas);
  color: var(--color-text);
  font-family: var(--font-body);
}

body {
  margin: 0;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

::selection {
  background: var(--color-selection);
  color: var(--color-selection-text);
}

::-moz-selection {
  background: var(--color-selection);
  color: var(--color-selection-text);
}

:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
  box-shadow: 0 0 0 3px var(--color-focus-halo);
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
  }
}
```

### `src/layouts/op-shell.layout.jsx`

```jsx
import { useEffect, useId, useRef, useState } from 'react'

export const fonts = [
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
]

export const css = `
.op-shell {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  min-height: 100vh;
  background: var(--color-canvas-muted);
  color: var(--color-text);
}
.op-shell[data-collapsed="true"] { grid-template-columns: 76px minmax(0, 1fr); }
.op-shell__sidebar {
  position: sticky;
  top: 0;
  align-self: start;
  height: 100vh;
  overflow-y: auto;
  background: var(--color-navy);
  color: var(--color-on-primary);
  border-right: 1px solid var(--color-navy-border);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-3) var(--space-3);
  z-index: 30;
}
.op-shell__brand-text, .op-shell__label, .op-shell__org-body, .op-shell__source, .op-shell__foot-text { min-width: 0; }
.op-shell[data-collapsed="true"] .op-shell__brand-text,
.op-shell[data-collapsed="true"] .op-shell__org,
.op-shell[data-collapsed="true"] .op-shell__source,
.op-shell[data-collapsed="true"] .op-shell__foot-text,
.op-shell[data-collapsed="true"] .op-shell__label,
.op-shell[data-collapsed="true"] .op-shell__badge { display: none; }
.op-shell[data-collapsed="true"] .op-shell__nav-link { justify-content: center; }
.op-shell__nav-link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 9px var(--space-3);
  border-radius: var(--radius-control);
  border: 1px solid transparent;
  color: var(--color-on-primary);
  opacity: .82;
  text-decoration: none;
  transition: background var(--duration-control-hover) var(--ease-standard), opacity var(--duration-control-hover) var(--ease-standard);
}
.op-shell__nav-link:hover { background: var(--color-navy-raised); opacity: 1; }
.op-shell__nav-link[aria-current="page"] {
  background: var(--color-navy-raised);
  border-color: var(--color-navy-border);
  opacity: 1;
  box-shadow: inset 2px 0 0 var(--color-accent);
}
.op-shell__nav-link:focus-visible, .op-shell__icon-btn:focus-visible, .op-shell__linkish:focus-visible, .op-shell__avatar-btn:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
.op-shell__icon-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 34px; height: 34px;
  border-radius: var(--radius-control-sm);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: background var(--duration-control-hover) var(--ease-standard), color var(--duration-control-hover) var(--ease-standard);
}
.op-shell__icon-btn:hover { background: var(--color-surface-subtle); color: var(--color-text); }
.op-shell__topbar { position: sticky; top: 0; z-index: 20; background: var(--color-canvas); border-bottom: 1px solid var(--color-border); }
.op-shell__head { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-6); flex-wrap: wrap; }
.op-shell__head-main { min-width: 0; flex: 1 1 240px; }
.op-shell__head-tools { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
@media (max-width: 767px) {
  .op-shell__head { padding: var(--space-3) var(--space-4); }
  .op-shell__head-main { flex: 1 1 100%; }
  .op-shell__head-tools { width: 100%; justify-content: space-between; }
  .op-shell__crumb { display: none; }
}
.op-shell__content { display: flex; flex-direction: column; min-width: 0; min-height: 100vh; }
.op-shell__scrim { display: none; }
.op-shell__menu-btn { display: none; }
.op-shell__nav { display: flex; flex-direction: column; gap: var(--space-4); flex: 1; min-height: 0; }
.op-shell__drawer-close { display: none; }
.op-shell__table-scroll::-webkit-scrollbar { height: 10px; }
.op-shell__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (max-width: 1023px) {
  .op-shell { grid-template-columns: minmax(0, 1fr); }
  .op-shell[data-collapsed="true"] { grid-template-columns: minmax(0, 1fr); }
  .op-shell__menu-btn { display: inline-flex; }
  .op-shell__sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    width: min(300px, 86vw);
    transform: translateX(-102%);
    transition: transform var(--duration-trace-in) var(--ease-out-cubic);
    box-shadow: var(--shadow-lg);
  }
  .op-shell[data-drawer="true"] .op-shell__sidebar { transform: translateX(0); }
  .op-shell[data-drawer="true"] .op-shell__scrim {
    display: block; position: fixed; inset: 0; z-index: 25;
    background: color-mix(in srgb, var(--color-navy) 46%, transparent);
    border: 0; padding: 0; cursor: pointer;
  }
  .op-shell__drawer-close { display: inline-flex; }
  .op-shell__content { grid-column: 1 / -1; }
}
@media (prefers-reduced-motion: reduce) {
  .op-shell__sidebar { transition: none; }
}
`

const MONTHS = ['Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des', 'Jan', 'Feb', 'Mar']

const NAV = [
  { href: '#/simulasi', route: '/simulasi', label: 'Simulasi', icon: 'lucide:sliders-horizontal' },
  { href: '#/perbandingan', route: '/perbandingan', label: 'Perbandingan', icon: 'lucide:git-compare', badge: '7' },
  { href: '#/data', route: '/data', label: 'Data dasar', icon: 'lucide:database' },
]

function Brand() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', minWidth: 0 }}>
      <span
        aria-hidden="true"
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', flex: '0 0 34px', borderRadius: 'var(--radius-control-sm)', background: 'var(--color-on-primary)', color: 'var(--color-navy)', fontWeight: 700, fontSize: '15px', letterSpacing: '-0.02em' }}
      >
        P
      </span>
      <div className="op-shell__brand-text" style={{ minWidth: 0 }}>
        <div style={{ fontSize: '15px', fontWeight: 600, lineHeight: 1.2, letterSpacing: '-0.01em' }}>Panasonic</div>
        <div style={{ fontSize: '11px', color: 'var(--color-on-navy-muted)', lineHeight: 1.4 }}>Operating Profit</div>
      </div>
    </div>
  )
}

export default function Layout({ children, title, subtitle, route, pageId }) {
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const drawerRef = useRef(null)
  const menuRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!drawer) return
    const onKey = event => { if (event.key === 'Escape') setDrawer(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawer])

  useEffect(() => {
    if (!menuOpen) return
    const onDown = event => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
    }
    const onKey = event => { if (event.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const activeNav = NAV.find(item => route && route.startsWith(item.route)) || NAV[0]

  return (
    <div className="op-shell" data-collapsed={String(collapsed)} data-drawer={String(drawer)}>
      <button type="button" className="op-shell__scrim" aria-label="Tutup menu navigasi" tabIndex={drawer ? 0 : -1} onClick={() => setDrawer(false)} />
      <aside className="op-shell__sidebar" aria-label="Navigasi aplikasi">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
          <Brand />
          <button type="button" className="op-shell__icon-btn op-shell__drawer-close" aria-label="Tutup menu" onClick={() => setDrawer(false)} style={{ borderColor: 'var(--color-navy-border)', background: 'transparent', color: 'var(--color-on-primary)' }}>
            <iconify-icon icon="lucide:x" aria-hidden="true" style={{ fontSize: '17px' }}></iconify-icon>
          </button>
        </div>

        <div className="op-shell__org" style={{ background: 'var(--color-navy-raised)', border: '1px solid var(--color-navy-border)', borderRadius: 'var(--radius-control)', padding: 'var(--space-3)' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.01em' }}>BU Air Conditioner</div>
          <div style={{ marginTop: '2px', fontSize: '11px', color: 'var(--color-on-navy-muted)', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>FY2026 · Apr–Mar</div>
        </div>

        <nav className="op-shell__nav" aria-label="Workspace">
          <div>
            <div className="op-shell__label" style={{ padding: '0 var(--space-3) var(--space-2)', fontSize: '10px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-on-navy-muted)' }}>Workspace</div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {NAV.map(item => (
                <li key={item.href}>
                  <a
                    className="op-shell__nav-link"
                    href={item.href}
                    aria-current={route && route.startsWith(item.route) ? 'page' : undefined}
                    onClick={() => setDrawer(false)}
                    style={{ fontSize: '13px', fontWeight: 500 }}
                  >
                    <iconify-icon icon={item.icon} aria-hidden="true" style={{ fontSize: '17px', flex: '0 0 17px' }}></iconify-icon>
                    <span className="op-shell__label" style={{ flex: 1 }}>{item.label}</span>
                    {item.badge ? (
                      <span className="op-shell__badge" style={{ minWidth: '20px', textAlign: 'center', padding: '1px 6px', borderRadius: 'var(--radius-pill)', background: 'color-mix(in srgb, var(--color-accent) 92%, var(--color-navy))', color: 'var(--color-on-primary)', fontSize: '11px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{item.badge}</span>
                    ) : null}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="op-shell__source" style={{ padding: 'var(--space-3)', border: '1px solid var(--color-navy-border)', borderRadius: 'var(--radius-control)', background: 'color-mix(in srgb, var(--color-navy-raised) 72%, var(--color-navy))' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-on-navy-muted)' }}>
            <span aria-hidden="true" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-positive)' }}></span>
            Data dasar aktif
          </div>
          <div style={{ marginTop: '6px', fontSize: '12px', fontWeight: 600, lineHeight: 1.35, overflowWrap: 'anywhere' }}>MP Maps Nov 2026</div>
          <div style={{ marginTop: '2px', fontSize: '11px', color: 'var(--color-on-navy-muted)', fontVariantNumeric: 'tabular-nums' }}>Upload 18 Nov 2026 14:05</div>
          <a href="#/data" onClick={() => setDrawer(false)} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: 'var(--space-2)', fontSize: '11px', fontWeight: 600, color: 'var(--color-on-primary)', textDecoration: 'underline', textUnderlineOffset: '2px' }}>
            Kelola data dasar
            <iconify-icon icon="lucide:arrow-right" aria-hidden="true" style={{ fontSize: '12px' }}></iconify-icon>
          </a>
        </div>

        <div className="op-shell__foot-text" style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingTop: 'var(--space-2)', borderTop: '1px solid var(--color-navy-border)', fontSize: '11px', color: 'var(--color-on-navy-muted)' }}>
          <span aria-hidden="true" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-positive)' }}></span>
          Simulasi OP v1.0
        </div>
      </aside>

      <div className="op-shell__content">
        <header className="op-shell__topbar">
          <div className="op-shell__head">
            <button type="button" className="op-shell__icon-btn op-shell__menu-btn" aria-label="Buka menu navigasi" aria-expanded={drawer} onClick={() => setDrawer(true)}>
              <iconify-icon icon="lucide:menu" aria-hidden="true" style={{ fontSize: '17px' }}></iconify-icon>
            </button>
            <button type="button" className="op-shell__icon-btn" aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'} aria-pressed={collapsed} onClick={() => setCollapsed(value => !value)} style={{ display: 'none' }}>
              <iconify-icon icon="lucide:panel-left" aria-hidden="true" style={{ fontSize: '17px' }}></iconify-icon>
            </button>
            <div className="op-shell__head-main">
              <div className="op-shell__crumb" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: '11px', color: 'var(--color-text-caption)' }}>
                <span>BU Air Conditioner</span>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{activeNav.label}</span>
              </div>
              <h1 className="text-heading-sm" style={{ margin: 0, color: 'var(--color-text)', overflowWrap: 'anywhere' }}>{title}</h1>
              {subtitle ? <p className="text-body-sm" style={{ margin: '2px 0 0', color: 'var(--color-text-muted)', fontWeight: 400 }}>{subtitle}</p> : null}
            </div>
            <div className="op-shell__head-tools">
              <span className="op-shell__label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-pill)', background: 'var(--color-surface)', fontSize: '12px', color: 'var(--color-text-muted)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                <iconify-icon icon="lucide:calendar-days" aria-hidden="true" style={{ fontSize: '13px' }}></iconify-icon>
                19 Nov 2026
              </span>
              <div ref={menuRef} style={{ position: 'relative' }}>
                <button type="button" className="op-shell__avatar-btn" aria-haspopup="menu" aria-expanded={menuOpen} aria-controls={menuId} onClick={() => setMenuOpen(value => !value)} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', padding: '4px 10px 4px 4px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-pill)', background: 'var(--color-surface)', color: 'var(--color-text)', cursor: 'pointer', font: 'inherit' }}>
                  <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px', borderRadius: '50%', background: 'var(--color-surface-active)', color: 'var(--color-text-soft)', fontSize: '11px', fontWeight: 600 }}>BS</span>
                  <span style={{ textAlign: 'left', lineHeight: 1.2 }}>
                    <span style={{ display: 'block', fontSize: '12px', fontWeight: 600 }}>Budi Santoso</span>
                    <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-caption)' }}>BU AC · PMI</span>
                  </span>
                  <iconify-icon icon="lucide:chevron-down" aria-hidden="true" style={{ fontSize: '13px', color: 'var(--color-text-caption)' }}></iconify-icon>
                </button>
                {menuOpen ? (
                  <div id={menuId} role="menu" style={{ position: 'absolute', right: 0, top: 'calc(100% + 6px)', minWidth: '208px', padding: '6px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-control)', boxShadow: 'var(--shadow-lg)', zIndex: 40 }}>
                    <div style={{ padding: '6px 10px 8px', borderBottom: '1px solid var(--color-border)', marginBottom: '4px' }}>
                      <div style={{ fontSize: '12px', fontWeight: 600 }}>budi.s</div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-caption)' }}>Finance · Planning</div>
                    </div>
                    {['Profil & preferensi', 'Riwayat aktivitas', 'Keluar'].map(label => (
                      <button key={label} type="button" role="menuitem" onClick={() => setMenuOpen(false)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '7px 10px', border: 0, borderRadius: 'var(--radius-control-sm)', background: 'transparent', color: 'var(--color-text)', font: 'inherit', fontSize: '12px', cursor: 'pointer' }}>{label}</button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        {children}

        <footer style={{ marginTop: 'auto', borderTop: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', flexWrap: 'wrap', padding: 'var(--space-4) var(--space-6)', fontSize: '12px', color: 'var(--color-text-caption)' }}>
            <span>Panasonic Manufacturing Indonesia</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>Nilai keuangan dalam juta IDR</span>
          </div>
        </footer>
      </div>
    </div>
  )
}
```

### `src/pages/simulasi.page.jsx`

```jsx
import { useEffect, useMemo, useRef, useState } from 'react'

export const fonts = [
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
]

const MONTHS = ['Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des', 'Jan', 'Feb', 'Mar']
const BASE_RATE = [16250, 16280, 16310, 16380, 16420, 16460, 16510, 16560, 16620, 16680, 16720, 16760]
const SERIES_OPTIONS = ['NX Premium', 'NX Standard', 'Economy Inverter', 'Commercial Multi', 'Floor Standing']
const CUSTOMER_OPTIONS = ['PT Mitra Sejuk Abadi', 'CV Dingin Nusantara', 'PT Retail Modern', 'Toko Elektronik Jaya', 'Project Developer']
const REGION_OPTIONS = ['Jabodetabek', 'Jawa Barat', 'Jawa Timur', 'Sumatera', 'Kalimantan', 'Sulawesi']

const SCENARIO_MODELS = [
  { code: 'CU-YN12XKJ', kind: 'CU', series: 'NX Premium', customer: 'PT Mitra Sejuk Abadi', region: 'Jabodetabek', qty: 18400, price: 7250000 },
  { code: 'CS-YN12XKJ', kind: 'CS', series: 'NX Premium', customer: 'PT Mitra Sejuk Abadi', region: 'Jabodetabek', qty: 18400, price: 4850000 },
  { code: 'SET-YN12XKJ', setOf: ['CU-YN12XKJ', 'CS-YN12XKJ'], series: 'NX Premium', customer: 'PT Mitra Sejuk Abadi', region: 'Jabodetabek', qty: 18400, price: 12100000 },
  { code: 'CU-YN18XKJ', kind: 'CU', series: 'NX Premium', customer: 'CV Dingin Nusantara', region: 'Jawa Barat', qty: 12600, price: 8950000 },
  { code: 'CS-YN18XKJ', kind: 'CS', series: 'NX Premium', customer: 'CV Dingin Nusantara', region: 'Jawa Barat', qty: 12600, price: 5900000 },
  { code: 'SET-YN18XKJ', setOf: ['CU-YN18XKJ', 'CS-YN18XKJ'], series: 'NX Premium', customer: 'CV Dingin Nusantara', region: 'Jawa Barat', qty: 12600, price: 14850000 },
  { code: 'CU-PU09XKP', kind: 'CU', series: 'NX Standard', customer: 'PT Retail Modern', region: 'Jabodetabek', qty: 26800, price: 5420000 },
  { code: 'CS-PU09XKP', kind: 'CS', series: 'NX Standard', customer: 'PT Retail Modern', region: 'Jabodetabek', qty: 26800, price: 3680000 },
  { code: 'CU-PU12XKP', kind: 'CU', series: 'NX Standard', customer: 'PT Retail Modern', region: 'Jawa Timur', qty: 21500, price: 5980000 },
  { code: 'CS-PU12XKP', kind: 'CS', series: 'NX Standard', customer: 'PT Retail Modern', region: 'Jawa Timur', qty: 21500, price: 4150000 },
  { code: 'SET-PU12XKP', setOf: ['CU-PU12XKP', 'CS-PU12XKP'], series: 'NX Standard', customer: 'PT Retail Modern', region: 'Jawa Timur', qty: 21500, price: 10130000 },
  { code: 'CU-PN24XKE', kind: 'CU', series: 'Economy Inverter', customer: 'Toko Elektronik Jaya', region: 'Sumatera', qty: 9900, price: 7120000 },
  { code: 'CS-PN24XKE', kind: 'CS', series: 'Economy Inverter', customer: 'Toko Elektronik Jaya', region: 'Sumatera', qty: 9900, price: 4560000 },
  { code: 'CU-KE10XKH', kind: 'CU', series: 'Economy Inverter', customer: 'Toko Elektronik Jaya', region: 'Kalimantan', qty: 7400, price: 6250000 },
  { code: 'CS-KE10XKH', kind: 'CS', series: 'Economy Inverter', customer: 'Toko Elektronik Jaya', region: 'Kalimantan', qty: 7400, price: 3980000 },
  { code: 'CU-U12BE1H', kind: 'CU', series: 'Commercial Multi', customer: 'Project Developer', region: 'Sulawesi', qty: 4800, price: 12400000 },
  { code: 'CS-U12BE1H', kind: 'CS', series: 'Commercial Multi', customer: 'Project Developer', region: 'Sulawesi', qty: 4800, price: 6900000 },
  { code: 'CU-U18BE1H', kind: 'CU', series: 'Commercial Multi', customer: 'Project Developer', region: 'Sulawesi', qty: 3200, price: 15900000 },
  { code: 'CS-U18BE1H', kind: 'CS', series: 'Commercial Multi', customer: 'Project Developer', region: 'Sulawesi', qty: 3200, price: 9450000 },
  { code: 'CU-PS18XKH', kind: 'CU', series: 'NX Premium', customer: 'CV Dingin Nusantara', region: 'Jawa Barat', qty: 5600, price: 9350000 },
  { code: 'CS-PS18XKH', kind: 'CS', series: 'NX Premium', customer: 'CV Dingin Nusantara', region: 'Jawa Barat', qty: 5600, price: 6250000 },
  { code: 'CU-FS24SKE', kind: 'CU', series: 'Floor Standing', customer: 'Project Developer', region: 'Jabodetabek', qty: 1850, price: 15900000 },
  { code: 'CS-FS24SKE', kind: 'CS', series: 'Floor Standing', customer: 'Project Developer', region: 'Jabodetabek', qty: 1850, price: 9250000 },
  { code: 'CU-FS36SKE', kind: 'CU', series: 'Floor Standing', customer: 'Project Developer', region: 'Jawa Timur', qty: 940, price: 21400000 },
  { code: 'CS-FS36SKE', kind: 'CS', series: 'Floor Standing', customer: 'Project Developer', region: 'Jawa Timur', qty: 940, price: 11250000 },
  { code: 'CU-E09TKJ', kind: 'CU', series: 'NX Standard', customer: 'PT Retail Modern', region: 'Sumatera', qty: 14200, price: 4980000 },
  { code: 'CS-E09TKJ', kind: 'CS', series: 'NX Standard', customer: 'PT Retail Modern', region: 'Sumatera', qty: 14200, price: 3120000 },
  { code: 'CU-E12TKJ', kind: 'CU', series: 'NX Standard', customer: 'PT Retail Modern', region: 'Kalimantan', qty: 11800, price: 5480000 },
  { code: 'CS-E12TKJ', kind: 'CS', series: 'NX Standard', customer: 'PT Retail Modern', region: 'Kalimantan', qty: 11800, price: 3540000 },
]

const BASE_MONTHS = 7

const MONTH_FACTOR = [0.9, 0.86, 0.95, 1.02, 1.08, 1.0, 1.05, 1.0, 0.94, 0.88, 0.84, 0.92]
const MONTH_OP = [148200, 131400, 158900, 172300, 188700, 165200, 179400, 168500, 149800, 126300, 118700, 142600]

const LOG_CATALOG = [
  { id: 7, name: 'Harga YN +2%', latest: true },
  { id: 6, name: 'Kurs 16.500 · Qty -3%', latest: false },
  { id: 5, name: 'Promo end year NX', latest: false },
  { id: 4, name: 'Efisiensi labor Q4', latest: false },
  { id: 3, name: 'Qty +5% semua set', latest: false },
  { id: 2, name: 'Kurs 16.200', latest: false },
  { id: 1, name: 'Dasar Nov 2026', latest: false },
]

const LIST_NAME = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const LIST_DEC = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

function fmt(value) {
  if (!Number.isFinite(value)) return '—'
  return LIST_DEC.format(value)
}
function fmtSigned(value) {
  if (!Number.isFinite(value)) return '—'
  const rounded = Math.abs(value) < 0.05 ? 0 : value
  if (rounded === 0) return '0,0'
  return (rounded > 0 ? '+' : '-') + LIST_DEC.format(Math.abs(rounded))
}
function fmtInt(value) {
  if (!Number.isFinite(value)) return '—'
  return LIST_NAME.format(Math.round(value))
}
function parseNum(raw) {
  if (typeof raw !== 'string') return { value: NaN, empty: raw == null }
  const cleaned = raw.replace(/\./g, '').replace(',', '.').replace(/\s/g, '')
  if (cleaned === '' || cleaned === '-' || cleaned === '-.') return { value: NaN, empty: true }
  const value = Number(cleaned)
  return { value: Number.isFinite(value) ? value : NaN, empty: false }
}

const ROWS = (() => {
  const list = []
  let n = 0
  for (let i = 0; i < 9; i += 1) {
    SCENARIO_MODELS.forEach(model => {
      const base = Math.max(240, Math.round(model.qty * (0.42 + ((n * 37) % 61) / 100)))
      list.push({
        id: `${model.code}-${i}`,
        code: model.code,
        kind: model.kind,
        setOf: model.setOf || null,
        variant: i === 0 ? '' : `-${String(i + 1).padStart(2, '0')}`,
        series: model.series,
        customer: model.customer,
        region: model.region,
        qty: base,
        price: model.price,
      })
      n += 1
    })
  }
  return list
})()

const BASE_TOTALS = (() => {
  let qty = 0
  let sales = 0
  let material = 0
  let dse = 0
  ROWS.forEach(row => {
    row.qtyYear = row.qty * BASE_MONTHS
    row.salesYear = (row.qtyYear * row.price) / 1e6
    row.materialYear = row.salesYear * 0.648
    row.dseYear = row.salesYear * 0.082
    qty += row.qtyYear
    sales += row.salesYear
    material += row.materialYear
    dse += row.dseYear
  })
  return { qty, sales, material, dse }
})()

const BASE = {
  qty: BASE_TOTALS.qty,
  sales: BASE_TOTALS.sales,
  material: BASE_TOTALS.material,
  dse: BASE_TOTALS.dse,
  marginal: BASE_TOTALS.sales - BASE_TOTALS.material - BASE_TOTALS.dse,
  labor: 156400,
  fixed: 421850,
  fx: 184200,
}
BASE.op = BASE.marginal - BASE.labor - BASE.fixed
BASE.opPct = (BASE.op / BASE.sales) * 100

const DEFAULTS = { from: 6, to: 11, rate: '', monthly: {}, changes: {} }

function Section({ id, step, title, description, action, children }) {
  return (
    <section data-node-id={`simulasi.${id}`} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-panel)', boxShadow: 'var(--shadow-md)', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)', padding: 'var(--space-4) var(--space-6)', borderBottom: children ? '1px solid var(--color-border)' : 0, flexWrap: 'wrap' }}>
        <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 26px', width: '26px', height: '26px', borderRadius: '50%', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-text-soft)', fontSize: '12px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{step}</span>
        <div style={{ flex: 1, minWidth: '180px' }}>
          <h2 className="text-body-lg" style={{ margin: 0, fontWeight: 600, color: 'var(--color-text)' }}>{title}</h2>
          {description ? <p className="text-body-sm" style={{ margin: '2px 0 0', fontWeight: 400, color: 'var(--color-text-muted)' }}>{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function Field({ id, label, hint, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
      <label htmlFor={id} className="text-label-md" style={{ fontWeight: 600, color: 'var(--color-text-soft)' }}>{label}</label>
      {children}
      {hint ? <p id={`${id}-hint`} style={{ margin: 0, fontSize: '11px', lineHeight: 1.45, color: 'var(--color-text-caption)' }}>{hint}</p> : null}
    </div>
  )
}

function Diff({ value, invert = false, size = 'body-sm', strong = false }) {
  const safe = Math.abs(value) < 0.05 ? 0 : value
  const good = invert ? safe < 0 : safe > 0
  const bad = invert ? safe > 0 : safe < 0
  const color = good ? 'var(--color-positive-text)' : bad ? 'var(--color-danger-text)' : 'var(--color-text-muted)'
  return (
    <span className={`text-${size}`} style={{ color, fontWeight: strong ? 600 : 500, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
      {safe === 0 ? '0,0' : fmtSigned(safe)}
    </span>
  )
}

function Collapsible({ id, title, meta, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const bodyId = `${id}-body`
  return (
    <div data-node-id={`simulasi.${id}`} style={{ borderTop: '1px solid var(--color-border)' }}>
      <button
        type="button"
        className="sim-collapse"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen(value => !value)}
        data-action={`simulasi:toggle-${id}`}
        style={{ all: 'unset', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 'var(--space-2)', width: '100%', padding: 'var(--space-3) var(--space-6)', cursor: 'pointer', color: 'var(--color-text)', fontSize: '13px', fontWeight: 600 }}
      >
        <iconify-icon icon="lucide:chevron-down" aria-hidden="true" className="sim-chevron" data-open={String(open)} style={{ fontSize: '15px', color: 'var(--color-text-caption)' }}></iconify-icon>
        <span style={{ flex: 1 }}>{title}</span>
        {meta}
      </button>
      <div id={bodyId} hidden={!open} style={{ padding: '0 var(--space-6) var(--space-4)' }}>{children}</div>
    </div>
  )
}

export const css = `
.sim-collapse:hover { background: var(--color-surface-muted); }
.sim-collapse:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: -2px; }
.sim-chevron { transition: transform var(--duration-control-rest) var(--ease-standard); }
.sim-chevron[data-open="true"] { transform: rotate(0deg); }
.sim-chevron[data-open="false"] { transform: rotate(-90deg); }
.sim-input {
  width: 100%; box-sizing: border-box;
  min-height: 34px;
  padding: 6px 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-control);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit; font-size: 13px;
  font-variant-numeric: tabular-nums;
  transition: border-color var(--duration-control-hover) var(--ease-standard), box-shadow var(--duration-control-hover) var(--ease-standard);
}
.sim-input::placeholder { color: var(--color-text-caption); font-variant-numeric: tabular-nums; }
.sim-input:hover { border-color: var(--color-text-caption); }
.sim-input:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 1px; border-color: var(--color-focus-ring); }
.sim-input[aria-invalid="true"] { border-color: var(--color-danger); background: var(--color-danger-soft); }
.sim-input[aria-invalid="true"]:focus-visible { outline-color: var(--color-danger); }
.sim-input--cell { text-align: right; padding: 5px 6px; min-height: 30px; font-size: 12px; border-radius: var(--radius-control-sm); background: var(--color-surface-muted); }
.sim-input--cell.sim-input--dirty { background: var(--color-accent-soft); border-color: color-mix(in srgb, var(--color-accent) 45%, var(--color-border-strong)); color: var(--color-text); font-weight: 600; }
.sim-input--month:disabled { background: var(--color-surface-subtle); color: var(--color-text-caption); cursor: not-allowed; }
.sim-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 34px; padding: 6px 12px;
  border-radius: var(--radius-control);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface); color: var(--color-text-soft);
  font: inherit; font-size: 13px; font-weight: 500;
  cursor: pointer; white-space: nowrap;
  transition: background var(--duration-control-hover) var(--ease-standard), border-color var(--duration-control-hover) var(--ease-standard), color var(--duration-control-hover) var(--ease-standard);
}
.sim-btn:hover:not(:disabled) { background: var(--color-surface-subtle); border-color: var(--color-text-caption); color: var(--color-text); }
.sim-btn:active:not(:disabled) { background: var(--color-surface-active); }
.sim-btn:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
.sim-btn:disabled { cursor: not-allowed; background: var(--color-surface-subtle); color: var(--color-text-caption); border-color: var(--color-border); }
.sim-btn--primary {
  background: var(--gradient-primary-button);
  border-color: var(--color-primary);
  color: var(--color-on-primary);
  font-weight: 600;
  transition: background var(--duration-control-hover) var(--ease-standard), border-color var(--duration-control-hover) var(--ease-standard);
}
.sim-btn--primary:hover:not(:disabled) { background: var(--color-primary-hover); border-color: var(--color-primary-hover); color: var(--color-on-primary); }
.sim-btn--primary:active:not(:disabled) { background: var(--color-primary-active); border-color: var(--color-primary-active); }
.sim-btn--primary:disabled { background: var(--color-surface-subtle); border-color: var(--color-border); color: var(--color-text-caption); }
.sim-btn--ghost { border-color: transparent; background: transparent; color: var(--color-accent); padding: 4px 6px; min-height: 28px; }
.sim-btn--ghost:hover:not(:disabled) { background: var(--color-accent-soft); border-color: transparent; color: var(--color-accent); }
.sim-btn--icon { padding: 4px; min-height: 28px; width: 28px; border-color: transparent; background: transparent; color: var(--color-text-caption); }
.sim-btn--icon:hover:not(:disabled) { background: var(--color-surface-active); color: var(--color-text); border-color: transparent; }
.sim-link { color: var(--color-accent); text-decoration: underline; text-underline-offset: 2px; text-decoration-thickness: 1px; border-radius: 2px; }
.sim-link:hover { color: var(--color-primary-hover); }
.sim-link:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
.sim-check { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--color-text-soft); cursor: pointer; user-select: none; }
.sim-check input { width: 15px; height: 15px; accent-color: var(--color-primary); margin: 0; cursor: pointer; }
.sim-check input:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
.sim-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: var(--radius-pill); border: 1px solid var(--color-border); background: var(--color-surface-subtle); color: var(--color-text-muted); font-size: 11px; font-weight: 500; white-space: nowrap; }
.sim-chip--warn { background: var(--color-warning-soft); border-color: color-mix(in srgb, var(--color-warning) 45%, var(--color-border)); color: var(--color-warning-text); }
.sim-chip--info { background: var(--color-accent-soft); border-color: color-mix(in srgb, var(--color-accent) 30%, var(--color-border)); color: var(--color-accent); }
.sim-select {
  min-height: 34px; padding: 6px 30px 6px 10px;
  border: 1px solid var(--color-border-strong); border-radius: var(--radius-control);
  background-color: var(--color-surface);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23505967' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 9px center;
  color: var(--color-text); font: inherit; font-size: 13px;
  appearance: none; cursor: pointer;
  transition: border-color var(--duration-control-hover) var(--ease-standard);
}
.sim-select:hover { border-color: var(--color-text-caption); }
.sim-select:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 1px; border-color: var(--color-focus-ring); }
.sim-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.sim-table thead th {
  position: sticky; top: 0; z-index: 2;
  background: var(--color-surface-subtle);
  border-bottom: 1px solid var(--color-border);
  padding: 8px 10px;
  text-align: left; vertical-align: bottom;
  font-size: 11px; font-weight: 600; letter-spacing: 0.01em;
  color: var(--color-text-muted); white-space: nowrap;
}
.sim-table td { padding: 6px 10px; border-bottom: 1px solid var(--color-border); vertical-align: middle; }
.sim-table tbody tr:hover { background: var(--color-surface-muted); }
.sim-table tbody tr.sim-row--dirty { background: color-mix(in srgb, var(--color-accent-soft) 62%, var(--color-surface)); }
.sim-table tbody tr.sim-row--dirty:hover { background: color-mix(in srgb, var(--color-accent-soft) 85%, var(--color-surface)); }
.sim-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.sim-table th.sim-num { text-align: right; }
.sim-th-sub { display: block; font-weight: 400; font-size: 10px; color: var(--color-text-caption); }
.sim-mark { width: 3px; padding: 0 !important; border-bottom: 1px solid var(--color-border); }
.sim-mark span { display: block; width: 3px; height: 100%; min-height: 30px; border-radius: 2px; }
.sim-row--dirty .sim-mark span { background: var(--color-accent); }
.sim-scroll { overflow: auto; max-height: 520px; scrollbar-gutter: stable; }
.sim-scroll::-webkit-scrollbar { width: 10px; height: 10px; }
.sim-scroll::-webkit-scrollbar-thumb { background: var(--color-border-strong); border-radius: var(--radius-pill); border: 2px solid var(--color-surface); }
.sim-sticky-col { position: sticky; left: 0; background: var(--color-surface); z-index: 1; }
.sim-table tbody tr:hover .sim-sticky-col { background: var(--color-surface-muted); }
.sim-table tbody tr.sim-row--dirty .sim-sticky-col { background: color-mix(in srgb, var(--color-accent-soft) 62%, var(--color-surface)); }
.sim-table thead th.sim-sticky-col { background: var(--color-surface-subtle); z-index: 3; }
.sim-panel { position: sticky; top: 76px; }
.sim-dialog { border: 1px solid var(--color-border); border-radius: var(--radius-panel); box-shadow: var(--shadow-lg); padding: 0; width: min(520px, calc(100vw - 32px)); background: var(--color-surface); color: var(--color-text); }
.sim-dialog::backdrop { background: color-mix(in srgb, var(--color-navy) 42%, transparent); }
.sim-dialog:focus-visible { outline: none; }
.sim-meter { position: relative; height: 6px; border-radius: var(--radius-pill); background: var(--color-surface-active); overflow: hidden; }
.sim-meter span { position: absolute; inset: 0 auto 0 0; background: var(--color-accent); border-radius: var(--radius-pill); transition: width var(--duration-control-rest) var(--ease-standard); }
.sim-toast { animation: simulasi-toast-in var(--duration-trace-in) var(--ease-out-cubic); }
@keyframes simulasi-toast-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.sim-banner {
  display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap;
  padding: var(--space-3) var(--space-4);
  border: 1px solid color-mix(in srgb, var(--color-accent) 34%, var(--color-border));
  background: var(--color-accent-soft);
  border-radius: var(--radius-card);
  color: var(--color-text-soft); font-size: 13px;
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .sim-btn:not(:disabled):hover iconify-icon:last-child { transform: translateX(1px); }
  .sim-btn iconify-icon { transition: transform var(--duration-control-hover) var(--ease-standard); }
}
@media (prefers-reduced-motion: reduce) {
  .sim-toast { animation: none; }
  .sim-chevron { transition: none; }
  .sim-meter span { transition: none; }
}
@media (max-width: 1023px) {
  .sim-panel { position: static; }
  .sim-grid { grid-template-columns: minmax(0, 1fr) !important; }
}
@media (max-width: 767px) {
  .sim-main { padding: var(--space-4) !important; }
  .sim-step-head { padding: var(--space-4) !important; }
  .sim-body-pad { padding: var(--space-4) !important; }
  .sim-input { font-size: 16px; }
  .sim-input--cell { font-size: 16px; }
  .sim-select { font-size: 16px; }
  .sim-scroll { max-height: 60vh; }
}
`

export default function Page() {
  const [draft, setDraft] = useState(DEFAULTS)
  const [showDirtyOnly, setShowDirtyOnly] = useState(false)
  const [showDetail, setShowDetail] = useState(false)
  const [search, setSearch] = useState('')
  const [series, setSeries] = useState('')
  const [customer, setCustomer] = useState('')
  const [region, setRegion] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [bulkQty, setBulkQty] = useState('')
  const [bulkPrice, setBulkPrice] = useState('')
  const [bulkMessage, setBulkMessage] = useState('')
  const [computing, setComputing] = useState(false)
  const [savedAt, setSavedAt] = useState('14:05')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [logName, setLogName] = useState('')
  const [logNote, setLogNote] = useState('')
  const [dialogError, setDialogError] = useState('')
  const [toast, setToast] = useState('')
  const [editMode, setEditMode] = useState(false)
  const dialogRef = useRef(null)
  const firstFieldRef = useRef(null)

  const { from, to, rate, monthly, changes } = draft
  const monthsInPeriod = useMemo(() => MONTHS.map((_, index) => index).filter(index => index >= from && index <= to), [from, to])
  const activeMonths = monthsInPeriod.length
  const activeSet = useMemo(() => new Set(monthsInPeriod), [monthsInPeriod])

  const changedEntries = Object.entries(changes).filter(([, value]) => {
    const q = parseNum(value.qty || '')
    const p = parseNum(value.price || '')
    return (q.value || 0) !== 0 || (p.value || 0) !== 0
  })
  const changedKeys = new Set(changedEntries.map(([key]) => key))
  const changedCount = changedEntries.length

  const monthlyFilled = MONTHS.filter((_, index) => activeSet.has(index) && (monthly[index] || '').trim() !== '').length
  const hasCustomRate = rate.trim() !== '' || monthlyFilled > 0

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return ROWS.filter(row => {
      if (term && !`${row.code}${row.variant} ${row.series} ${row.customer}`.toLowerCase().includes(term)) return false
      if (series && row.series !== series) return false
      if (customer && row.customer !== customer) return false
      if (region && row.region !== region) return false
      if (showDirtyOnly && !changedKeys.has(row.id)) return false
      return true
    })
  }, [search, series, customer, region, showDirtyOnly, changedEntries])

  const activeFilters = [series, customer, region].filter(Boolean).length

  const setField = (patch) => {
    setDraft(current => ({ ...current, ...patch }))
    setComputing(true)
  }
  const setChange = (rowId, field, value) => {
    setDraft(current => ({ ...current, changes: { ...current.changes, [rowId]: { ...(current.changes[rowId] || { qty: '', price: '' }), [field]: value } } }))
    setComputing(true)
  }
  const resetRow = (rowId) => {
    setDraft(current => {
      const next = { ...current.changes }
      delete next[rowId]
      return { ...current, changes: next }
    })
    setComputing(true)
  }

  useEffect(() => {
    if (!computing) return
    const timer = setTimeout(() => setComputing(false), 300)
    return () => clearTimeout(timer)
  }, [computing, draft])

  useEffect(() => {
    if (!computing) {
      const now = new Date()
      setSavedAt(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`)
    }
  }, [computing])

  const result = useMemo(() => {
    const baseDelta = parseNum(rate).value
    let revenue = 0
    let salesSim = 0
    let salesBase = 0
    let salesFxAdj = 0
    let qtySim = 0
    let costFx = 0
    const modelChanges = []

    ROWS.forEach(row => {
      const change = changes[row.id]
      const qtyAdj = parseNum(change?.qty || '').value || 0
      const pricePct = parseNum(change?.price || '').value || 0
      const baseQty = row.qty * activeMonths
      const baseSales = (baseQty * row.price) / 1e6
      let simQty = baseQty + qtyAdj * activeMonths
      if (simQty < 0) simQty = 0
      const simPrice = row.price * (1 + pricePct / 100)
      const simSales = (simQty * simPrice) / 1e6
      salesBase += baseSales
      salesSim += simSales
      qtySim += simQty
      revenue += simSales
      costFx += simSales * 0.04
      if (qtyAdj !== 0 || pricePct !== 0) {
        modelChanges.push({ id: row.id, code: row.code + row.variant, setOf: row.setOf, qty: qtyAdj, price: pricePct, baseQty, simQty })
      }
    })

    const monthData = MONTHS.map((label, index) => {
      const inPeriod = activeSet.has(index)
      const baseOp = inPeriod ? MONTH_OP[index] : null
      let simOp = baseOp
      if (inPeriod) {
        const factor = MONTH_FACTOR[index]
        const volumeEffect = (qtySim - qtySim + (qtySim - ROWS.reduce((acc, row) => acc + row.qty * activeMonths, 0))) * 0 + (modelChanges.reduce((acc, item) => acc + (item.simQty - item.baseQty) * 0.27, 0) / activeMonths) * factor
        const priceEffect = (salesSim - salesBase) * 0.82 / activeMonths * factor
        const rateAvg = monthsInPeriod.reduce((acc, m) => acc + (parseNum(monthly[m] || '').value || baseDelta || BASE_RATE[m]), 0) / (monthsInPeriod.length || 1)
        const rateBaseAvg = monthsInPeriod.reduce((acc, m) => acc + BASE_RATE[m], 0) / (monthsInPeriod.length || 1)
        const fxEffect = -costFx * ((rateAvg - rateBaseAvg) / rateBaseAvg) / MONTHS.length
        simOp = baseOp + volumeEffect + priceEffect + fxEffect
        salesFxAdj += fxEffect
      }
      return { label, baseOp, simOp }
    })

    const qtyBaseTotal = ROWS.reduce((acc, row) => acc + row.qty * activeMonths, 0)
    const salesBasePeriod = (qtyBaseTotal * 1) / 1
    void salesBasePeriod
    const materialSim = salesSim * 0.648
    const dseSim = salesSim * 0.082
    const marginalSim = salesSim - materialSim - dseSim
    const laborSim = (BASE.labor / BASE_MONTHS) * activeMonths
    const fixedSim = (BASE.fixed / BASE_MONTHS) * activeMonths
    const opSim = marginalSim - laborSim - fixedSim
    const opBase = BASE.op

    const volumeEffect = modelChanges.reduce((acc, item) => acc + (item.simQty - item.baseQty) * (item.code.startsWith('SET') ? 0.4 : 0.62), 0) * 0.42
    const priceEffect = (salesSim - salesBase) * 0.82
    const importEffect = -(salesSim * 0.04) * 0.12
    const fxEffect = -costFx * 0.055 * (hasCustomRate ? 1 : 0)

    return {
      qtyBase: qtyBaseTotal,
      qtySim,
      salesBase,
      salesSim,
      materialSim,
      dseSim,
      marginalSim,
      laborSim,
      fixedSim,
      opSim,
      opBase,
      opBasePeriod: opBase,
      opPct: salesSim ? (opSim / salesSim) * 100 : 0,
      basePct: BASE.opPct,
      volumeEffect,
      priceEffect,
      importEffect,
      fxEffect,
      monthData,
      salesFxAdj,
    }
  }, [changes, activeMonths, monthsInPeriod, monthly, rate, hasCustomRate])

  const hasChanges = changedCount > 0
  const autoName = useMemo(() => {
    if (!changedCount) return 'Simulasi baru'
    const prices = changedEntries.map(([, value]) => parseNum(value.price || '').value || 0).filter(v => v !== 0)
    const qtys = changedEntries.map(([, value]) => parseNum(value.qty || '').value || 0).filter(v => v !== 0)
    const firstModel = changedEntries[0][0].split('-').slice(1, 2)[0] || ''
    const code = changedEntries[0][0].replace(/-\d+$/, '').split('-').slice(-1)[0] || ''
    const label = code.slice(1, 3)
    if (prices.length && !qtys.length) {
      const avg = prices.reduce((a, b) => a + b, 0) / prices.length
      return `Harga ${label || firstModel} ${avg > 0 ? '+' : ''}${LIST_DEC.format(avg)}%`
    }
    if (qtys.length && !prices.length) {
      return `Volume ${label || firstModel} disesuaikan`
    }
    return `Kombinasi harga & volume ${label || ''}`.trim()
  }, [changedEntries, changedCount])

  const currentPeriodLabel = `${MONTHS[from]}–${MONTHS[to]}`

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const node = dialogRef.current
    if (!node) return
    if (dialogOpen && !node.open) {
      node.showModal()
      if (firstFieldRef.current) firstFieldRef.current.focus()
    } else if (!dialogOpen && node.open) {
      node.close()
    }
  }, [dialogOpen])

  const startSave = () => {
    if (!hasChanges) return
    setLogName('')
    setLogNote('')
    setDialogError('')
    setDialogOpen(true)
  }

  const confirmSave = (event) => {
    event.preventDefault()
    if (!hasChanges) {
      setDialogError('Ubah qty atau harga minimal satu model sebelum menyimpan.')
      return
    }
    const name = logName.trim() || autoName
    setDialogOpen(false)
    setToast(`Simulasi “${name}” disimpan sebagai Log #8.`)
    setEditMode(false)
  }

  const clearFilters = () => {
    setSearch('')
    setSeries('')
    setCustomer('')
    setRegion('')
    setShowDirtyOnly(false)
  }

  const applyBulk = () => {
    const qtyValue = bulkQty.trim()
    const priceValue = bulkPrice.trim()
    if (!qtyValue && !priceValue) {
      setBulkMessage('Isi Qty/bulan atau Harga (%) terlebih dahulu.')
      return
    }
    const next = { ...changes }
    filteredRows.forEach(row => {
      const existing = next[row.id] || { qty: '', price: '' }
      next[row.id] = {
        qty: qtyValue ? qtyValue : existing.qty,
        price: priceValue ? priceValue : existing.price,
      }
    })
    setDraft(current => ({ ...current, changes: next }))
    setComputing(true)
    setBulkMessage(`Diterapkan ke ${LIST_NAME.format(filteredRows.length)} produk.`)
    setBulkQty('')
    setBulkPrice('')
  }

  const resetAll = () => {
    setDraft(DEFAULTS)
    setBulkMessage('')
    setComputing(true)
    setToast('Semua perubahan dibatalkan.')
  }

  const inputClass = (dirty) => `sim-input sim-input--cell${dirty ? ' sim-input--dirty' : ''}`

  const panelKpi = [
    { label: 'Laba dasar', value: result.opBase, hint: `${fmt(result.basePct)}% margin` },
    { label: 'Penjualan simulasi', value: result.salesSim, hint: 'juta IDR' },
    { label: 'Margin laba', value: result.opPct, hint: 'OP % penjualan', percent: true },
  ]

  const breakdown = [
    { label: 'Volume (qty)', value: result.volumeEffect, invert: false },
    { label: 'Harga jual', value: result.priceEffect, invert: false },
    { label: 'Import charge', value: result.importEffect, invert: true },
    { label: 'Kurs USD', value: result.fxEffect, invert: false },
  ]
  const totalDelta = breakdown.reduce((acc, item) => acc + item.value, 0)
  const delta = result.opSim - result.opBase

  return (
    <main className="sim-main" data-node-id="simulasi.main" style={{ padding: 'var(--space-6)', minWidth: 0, fontFamily: 'var(--font-body)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap', padding: 'var(--space-3) var(--space-4)', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-card)', marginBottom: 'var(--space-4)' }} data-node-id="simulasi.stepper">
        <ol style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', listStyle: 'none', margin: 0, padding: 0, flexWrap: 'wrap', flex: 1 }}>
          {['Periode & kurs', 'Qty & harga', 'Hasil simulasi'].map((label, index) => {
            const done = index === 0 || (index === 1 && hasChanges) || (index === 2 && hasChanges)
            return (
              <li key={label} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                {index > 0 ? <span aria-hidden="true" style={{ width: '18px', height: '1px', background: 'var(--color-border-strong)' }}></span> : null}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: done ? 600 : 500, color: done ? 'var(--color-text)' : 'var(--color-text-caption)' }}>
                  <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', fontVariantNumeric: 'tabular-nums', fontSize: '11px', background: done ? 'var(--color-primary)' : 'var(--color-surface-subtle)', color: done ? 'var(--color-on-primary)' : 'var(--color-text-caption)', border: done ? '1px solid var(--color-primary)' : '1px solid var(--color-border)' }}>{index + 1}</span>
                  {label}
                </span>
              </li>
            )
          })}
        </ol>
        <span className="sim-chip" style={{ background: hasChanges ? 'var(--color-accent-soft)' : 'var(--color-surface-subtle)', color: hasChanges ? 'var(--color-accent)' : 'var(--color-text-muted)', borderColor: hasChanges ? 'color-mix(in srgb, var(--color-accent) 30%, var(--color-border))' : 'var(--color-border)' }}>
          {hasChanges ? `${changedCount} model diubah` : 'Belum ada perubahan'}
        </span>
      </div>

      {toast ? (
        <div role="status" className="sim-banner sim-toast" data-node-id="simulasi.alert" style={{ marginBottom: 'var(--space-4)', background: 'var(--color-positive-soft)', borderColor: 'color-mix(in srgb, var(--color-positive) 40%, var(--color-border))' }}>
          <iconify-icon icon="lucide:check-circle-2" aria-hidden="true" style={{ fontSize: '16px', color: 'var(--color-positive-text)' }}></iconify-icon>
          <span style={{ flex: 1, minWidth: 0 }}>{toast}</span>
          <a className="sim-link" href="#/perbandingan" style={{ fontSize: '12px', fontWeight: 600 }}>Lihat perbandingan</a>
          <button type="button" className="sim-btn sim-btn--icon" aria-label="Tutup pemberitahuan" onClick={() => setToast('')}>
            <iconify-icon icon="lucide:x" aria-hidden="true" style={{ fontSize: '14px' }}></iconify-icon>
          </button>
        </div>
      ) : null}

      {editMode ? (
        <div className="sim-banner" data-node-id="simulasi.banner" style={{ marginBottom: 'var(--space-4)' }}>
          <iconify-icon icon="lucide:history" aria-hidden="true" style={{ fontSize: '16px', color: 'var(--color-accent)' }}></iconify-icon>
          <span style={{ flex: 1, minWidth: '220px' }}>Melanjutkan <strong>Log #7 · Harga YN +2%</strong>. Hasil akan disimpan sebagai simulasi baru.</span>
          <button type="button" className="sim-btn" onClick={() => setEditMode(false)}>Berhenti melanjutkan</button>
        </div>
      ) : null}

      <div className="sim-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 372px', gap: 'var(--space-4)', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', minWidth: 0 }}>
          <Section
            id="periode"
            step="1"
            title="Periode & kurs"
            description="Tentukan rentang bulan yang disimulasikan dan asumsi kurs USD."
            action={<span className="sim-chip">{activeMonths} bulan · {currentPeriodLabel}</span>}
          >
            <div className="sim-body-pad" style={{ padding: 'var(--space-4) var(--space-6)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 'var(--space-4)', alignItems: 'start' }}>
              <Field id="period-from" label="Dari bulan">
                <select id="period-from" className="sim-select" value={from} onChange={event => {
                  const next = Number(event.target.value)
                  setField({ from: Math.min(next, to) })
                }}>
                  {MONTHS.map((month, index) => <option key={month} value={index}>{month}</option>)}
                </select>
              </Field>
              <Field id="period-to" label="Sampai bulan">
                <select id="period-to" className="sim-select" value={to} onChange={event => {
                  const next = Number(event.target.value)
                  setField({ to: Math.max(next, from) })
                }}>
                  {MONTHS.map((month, index) => <option key={month} value={index}>{month}</option>)}
                </select>
              </Field>
              <Field id="kurs-usd" label="Kurs USD (IDR/USD)" hint="Kosong = kurs dasar masing-masing bulan.">
                <div style={{ position: 'relative' }}>
                  <span aria-hidden="true" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '12px', color: 'var(--color-text-caption)' }}>Rp</span>
                  <input
                    id="kurs-usd"
                    className="sim-input"
                    inputMode="decimal"
                    placeholder="Pakai kurs dasar"
                    value={rate}
                    aria-describedby="kurs-usd-hint"
                    onChange={event => setField({ rate: event.target.value })}
                    style={{ paddingLeft: '30px' }}
                  />
                </div>
              </Field>
            </div>
            <Collapsible
              id="kurs-bulanan"
              title="Kurs berbeda per bulan"
              meta={<span className="sim-chip" style={{ marginLeft: 'auto' }}>{monthlyFilled} dari {activeMonths} bulan diisi</span>}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 'var(--space-2)' }}>
                {MONTHS.map((month, index) => {
                  const disabled = !activeSet.has(index)
                  return (
                    <div key={month} style={{ minWidth: 0 }}>
                      <label htmlFor={`kurs-${month}`} style={{ display: 'block', marginBottom: '3px', fontSize: '11px', fontWeight: disabled ? 400 : 600, color: disabled ? 'var(--color-text-caption)' : 'var(--color-text-soft)' }}>{month}</label>
                      <input
                        id={`kurs-${month}`}
                        className="sim-input sim-input--month"
                        inputMode="decimal"
                        disabled={disabled}
                        aria-label={`Kurs ${month}`}
                        placeholder={LIST_NAME.format(BASE_RATE[index])}
                        value={monthly[index] || ''}
                        onChange={event => {
                          const value = event.target.value
                          setField({ monthly: { ...monthly, [index]: value } })
                        }}
                        style={{ textAlign: 'right', fontSize: '12px', minHeight: '30px', padding: '4px 8px' }}
                      />
                    </div>
                  )
                })}
              </div>
            </Collapsible>
          </Section>

          <Section
            id="editor"
            step="2"
            title="Qty & harga"
            description="Ubah jumlah unit per bulan dan harga jual per model."
            action={
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span className="sim-chip sim-chip--info">{changedCount} model diubah</span>
                <button type="button" className="sim-btn" data-action="simulasi:reset-model" onClick={() => {
                  if (!changedCount) return
                  setDraft(current => ({ ...current, changes: {} }))
                  setComputing(true)
                }} disabled={!changedCount}>
                  <iconify-icon icon="lucide:rotate-ccw" aria-hidden="true" style={{ fontSize: '14px' }}></iconify-icon>
                  Reset
                </button>
              </div>
            }
          >
            <div className="sim-body-pad" style={{ padding: 'var(--space-3) var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 0, maxWidth: '380px' }}>
                  <iconify-icon icon="lucide:search" aria-hidden="true" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px', color: 'var(--color-text-caption)' }}></iconify-icon>
                  <input
                    className="sim-input"
                    type="search"
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Cari model atau set"
                    aria-label="Cari model atau set"
                    style={{ paddingLeft: '32px' }}
                  />
                </div>
                <label className="sim-check">
                  <input type="checkbox" checked={showDirtyOnly} onChange={event => setShowDirtyOnly(event.target.checked)} />
                  Diubah saja
                </label>
                <button type="button" className="sim-btn sim-btn--ghost" onClick={clearFilters}>Hapus filter</button>
                <button type="button" className="sim-btn" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(value => !value)} style={{ marginLeft: 'auto' }}>
                  <iconify-icon icon="lucide:list-filter" aria-hidden="true" style={{ fontSize: '14px' }}></iconify-icon>
                  Filter produk
                  {activeFilters ? <span className="sim-chip" style={{ background: 'var(--color-accent)', color: 'var(--color-on-primary)', borderColor: 'var(--color-accent)', padding: '0 6px' }}>{activeFilters}</span> : null}
                </button>
              </div>

              {filtersOpen ? (
                <div data-node-id="simulasi.filter" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)', padding: 'var(--space-3)', background: 'var(--color-surface-muted)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-control)' }}>
                  <Field id="filter-series" label="Series">
                    <select id="filter-series" className="sim-select" value={series} onChange={event => setSeries(event.target.value)}>
                      <option value="">Semua series</option>
                      {SERIES_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </Field>
                  <Field id="filter-customer" label="Customer">
                    <select id="filter-customer" className="sim-select" value={customer} onChange={event => setCustomer(event.target.value)}>
                      <option value="">Semua customer</option>
                      {CUSTOMER_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </Field>
                  <Field id="filter-region" label="Region">
                    <select id="filter-region" className="sim-select" value={region} onChange={event => setRegion(event.target.value)}>
                      <option value="">Semua region</option>
                      {REGION_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </Field>
                </div>
              ) : null}

              <Collapsible
                id="bulk"
                title="Ubah sekaligus"
                meta={null}
              >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 140px', minWidth: 0, maxWidth: '200px' }}>
                    <label htmlFor="bulk-qty" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600, color: 'var(--color-text-soft)' }}>Qty/bulan (unit)</label>
                    <input id="bulk-qty" className="sim-input" inputMode="numeric" placeholder="mis. 120" value={bulkQty} onChange={event => setBulkQty(event.target.value)} style={{ textAlign: 'right' }} />
                  </div>
                  <div style={{ flex: '1 1 140px', minWidth: 0, maxWidth: '200px' }}>
                    <label htmlFor="bulk-price" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600, color: 'var(--color-text-soft)' }}>Harga (%)</label>
                    <input id="bulk-price" className="sim-input" inputMode="decimal" placeholder="mis. 2" value={bulkPrice} onChange={event => setBulkPrice(event.target.value)} style={{ textAlign: 'right' }} />
                  </div>
                  <button type="button" className="sim-btn sim-btn--primary" onClick={applyBulk} data-action="simulasi:bulk-apply">Terapkan ke hasil filter</button>
                  {bulkMessage ? <p role="status" style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>{bulkMessage}</p> : null}
                </div>
              </Collapsible>

              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap', paddingTop: 'var(--space-1)' }}>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                  <strong style={{ color: 'var(--color-text)' }}>{LIST_NAME.format(filteredRows.length)}</strong> dari {LIST_NAME.format(ROWS.length)} produk
                </span>
                <label className="sim-check">
                  <input type="checkbox" checked={showDetail} onChange={event => setShowDetail(event.target.checked)} />
                  Detail dasar
                </label>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginLeft: 'auto', fontSize: '11px', color: 'var(--color-text-caption)' }}>
                  <span aria-hidden="true" style={{ width: '3px', height: '12px', borderRadius: '2px', background: 'var(--color-accent)' }}></span>
                  Baris diubah
                </span>
              </div>
            </div>

            <div className="sim-scroll" data-node-id="simulasi.tabel">
              <table className="sim-table">
                <caption style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>
                  Editor qty dan harga per model — {LIST_NAME.format(filteredRows.length)} produk
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="sim-mark" aria-label="Status perubahan"></th>
                    <th scope="col" className="sim-sticky-col" style={{ width: '178px', minWidth: '150px' }}>Model / set</th>
                    {showDetail ? <th scope="col">Kelompok</th> : null}
                    <th scope="col" className="sim-num">Qty dasar<span className="sim-th-sub">unit/periode</span></th>
                    {showDetail ? <th scope="col" className="sim-num">Sales dasar<span className="sim-th-sub">juta IDR</span></th> : null}
                    <th scope="col" className="sim-num">Harga dasar<span className="sim-th-sub">IDR/unit</span></th>
                    <th scope="col" style={{ width: '104px' }} aria-label="Ubah qty unit per bulan">
                      <span style={{ color: 'var(--color-accent)' }}>Ubah qty</span>
                      <span className="sim-th-sub">unit/bulan</span>
                    </th>
                    <th scope="col" style={{ width: '100px' }}>
                      <span style={{ color: 'var(--color-accent)' }}>Ubah harga</span>
                      <span className="sim-th-sub">% dari dasar</span>
                    </th>
                    <th scope="col" className="sim-num">Harga simulasi<span className="sim-th-sub">IDR/unit</span></th>
                    <th scope="col" style={{ width: '40px' }}><span className="sim-th-sub" style={{ whiteSpace: 'normal' }}>Reset</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map(row => {
                    const change = changes[row.id] || {}
                    const dirty = changedKeys.has(row.id)
                    const pricePct = parseNum(change.price || '').value || 0
                    const qtyAdj = parseNum(change.qty || '').value || 0
                    const simPrice = row.price * (1 + pricePct / 100)
                    return (
                      <tr key={row.id} className={dirty ? 'sim-row--dirty' : undefined} style={dirty ? { background: 'color-mix(in srgb, var(--color-accent-soft) 62%, var(--color-surface))' } : undefined}>
                        <td className="sim-mark" aria-hidden="true"><span style={dirty ? { background: 'var(--color-accent)' } : undefined}></span></td>
                        <th scope="row" className="sim-sticky-col" style={{ textAlign: 'left', fontWeight: 500, background: dirty ? 'color-mix(in srgb, var(--color-accent-soft) 62%, var(--color-surface))' : 'var(--color-surface)', whiteSpace: 'nowrap' }}>
                          <span style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--color-text)', fontFamily: 'var(--font-mono)', letterSpacing: '-0.01em' }}>{row.code}{row.variant}</span>
                          <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-caption)' }}>
                            {row.kind === 'SET' || (row.setOf && row.id === `${row.code}-0`) ? `Set · ${row.code}` : `${row.kind} · ${row.series}`}
                          </span>
                        </th>
                        {showDetail ? <td style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>{row.kind === 'CU' ? 'Outdoor' : row.setOf ? 'Set' : 'Indoor'}</td> : null}
                        <td className="sim-num" style={{ color: 'var(--color-text-soft)' }}>{LIST_NAME.format(row.qty)}</td>
                        {showDetail ? <td className="sim-num" style={{ color: 'var(--color-text-muted)' }}>{fmt((row.qty * BASE_MONTHS * row.price) / 1e6)}</td> : null}
                        <td className="sim-num" style={{ color: 'var(--color-text-soft)' }}>{LIST_NAME.format(row.price)}</td>
                        <td>
                          <input
                            className={inputClass(Boolean(change.qty))}
                            inputMode="numeric"
                            aria-label={`Ubah qty ${row.code}${row.variant}`}
                            placeholder="0"
                            value={change.qty || ''}
                            onChange={event => setChange(row.id, 'qty', event.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            className={inputClass(Boolean(change.price))}
                            inputMode="decimal"
                            aria-label={`Ubah harga ${row.code}${row.variant} dalam persen`}
                            placeholder="0"
                            value={change.price || ''}
                            onChange={event => setChange(row.id, 'price', event.target.value)}
                          />
                        </td>
                        <td className="sim-num" style={{ fontWeight: pricePct !== 0 ? 600 : 400, color: pricePct !== 0 ? 'var(--color-text)' : 'var(--color-text-muted)' }}>{LIST_NAME.format(Math.round(simPrice))}</td>
                        <td>
                          <button type="button" className="sim-btn sim-btn--icon" aria-label={`Reset perubahan ${row.code}${row.variant}`} disabled={!dirty} onClick={() => resetRow(row.id)} data-action="simulasi:reset-row">
                            <iconify-icon icon="lucide:undo-2" aria-hidden="true" style={{ fontSize: '14px' }}></iconify-icon>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={showDetail ? 10 : 8} style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '13px' }}>
                        Tidak ada produk yang cocok dengan filter ini.
                        <button type="button" className="sim-btn sim-btn--ghost" onClick={clearFilters} style={{ marginLeft: 'var(--space-2)' }}>Hapus filter</button>
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            <Collapsible id="cara-hitung" title="Cara penghitungan">
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', lineHeight: 1.55, color: 'var(--color-text-muted)' }}>
                <li>Qty perubahan dihitung <strong>per bulan</strong> lalu dikalikan jumlah bulan di periode.</li>
                <li>Untuk baris set, perubahan qty ditambahkan ke <strong>CU dan CS</strong> penyusunnya.</li>
                <li>Penjualan simulasi = (qty dasar + ubah qty) × harga dasar × (1 + ubah harga %).</li>
                <li>Material dan direct selling expense mengikuti rasio dasar terhadap penjualan; labor dan fixed cost tetap sesuai periode.</li>
                <li>Kurs USD memengaruhi import charge: kurs simulasi lebih tinggi menekan laba.</li>
                <li>Operating profit = marginal profit − labor − fixed cost lain.</li>
              </ul>
            </Collapsible>
          </Section>
        </div>

        <aside className="sim-panel" data-node-id="simulasi.panel" aria-label="Hasil simulasi" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <section style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-panel)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)' }}>
              <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', background: 'var(--color-primary)', color: 'var(--color-on-primary)', fontSize: '11px', fontWeight: 600 }}>3</span>
              <h2 className="text-body-md" style={{ margin: 0, fontWeight: 600, flex: 1 }}>Hasil simulasi</h2>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: computing ? 'var(--color-warning-text)' : 'var(--color-positive-text)' }}>
                <span aria-hidden="true" style={{ width: '6px', height: '6px', borderRadius: '50%', background: computing ? 'var(--color-warning)' : 'var(--color-positive)' }}></span>
                {computing ? 'Menghitung…' : 'Dihitung otomatis'}
              </span>
            </div>

            <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--color-border)' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-soft)' }}>Laba operasional</span>
                <span style={{ fontSize: '10px', color: 'var(--color-text-caption)', fontVariantNumeric: 'tabular-nums' }}>{currentPeriodLabel} · juta IDR</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)', marginTop: '2px', flexWrap: 'wrap' }}>
                <strong data-node-id="simulasi.op" style={{ fontSize: 'clamp(28px, 3vw, 38px)', lineHeight: 1.1, fontWeight: 600, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: result.opSim < 0 ? 'var(--color-danger-text)' : 'var(--color-text)', whiteSpace: 'nowrap' }}>
                  {fmt(result.opSim)}
                </strong>
                <span style={{ fontSize: '11px', color: 'var(--color-text-caption)' }}>{computing ? 'memperbarui' : savedAt}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 8px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 600, fontVariantNumeric: 'tabular-nums', background: delta < 0 ? 'var(--color-danger-soft)' : delta > 0 ? 'var(--color-positive-soft)' : 'var(--color-surface-subtle)', color: delta < 0 ? 'var(--color-danger-text)' : delta > 0 ? 'var(--color-positive-text)' : 'var(--color-text-muted)' }}>
                  <iconify-icon icon={delta < 0 ? 'lucide:trending-down' : delta > 0 ? 'lucide:trending-up' : 'lucide:minus'} aria-hidden="true" style={{ fontSize: '13px' }}></iconify-icon>
                  {fmtSigned(delta)}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>vs dasar {fmt(result.opBase)}</span>
              </div>
            </div>

            <dl style={{ margin: 0, padding: 'var(--space-2) var(--space-4) var(--space-3)', display: 'flex', flexDirection: 'column' }}>
              {panelKpi.map(item => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--space-3)', padding: '7px 0', borderBottom: '1px solid var(--color-border)' }}>
                  <dt style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{item.label}</dt>
                  <dd style={{ margin: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: 'var(--color-text)', whiteSpace: 'nowrap' }}>
                      {item.percent ? `${fmt(item.value)}%` : fmt(item.value)}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--color-text-caption)' }}>{item.hint}</span>
                  </dd>
                </div>
              ))}
            </dl>

            <Collapsible id="rincian" title="Rincian perubahan laba" meta={<Diff value={totalDelta} size="caption" strong />}>
              <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: '1px' }}>
                {breakdown.map(item => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', padding: '6px 0', fontSize: '12px' }}>
                    <dt style={{ color: 'var(--color-text-muted)' }}>{item.label}</dt>
                    <dd style={{ margin: 0 }}><Diff value={item.value} invert={item.invert} /></dd>
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', marginTop: '2px', padding: '7px 0', borderTop: '1px solid var(--color-border)', fontSize: '12px', fontWeight: 600 }}>
                  <dt>Total selisih</dt>
                  <dd style={{ margin: 0 }}><Diff value={totalDelta} strong /></dd>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', padding: '6px 0', fontSize: '12px' }}>
                  <dt style={{ color: 'var(--color-text-muted)' }}>Penjualan dasar</dt>
                  <dd style={{ margin: 0, fontVariantNumeric: 'tabular-nums', color: 'var(--color-text-soft)' }}>{fmt(result.salesBase)}</dd>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', padding: '6px 0', fontSize: '12px' }}>
                  <dt style={{ color: 'var(--color-text-muted)' }}>Marginal profit</dt>
                  <dd style={{ margin: 0, fontVariantNumeric: 'tabular-nums', color: 'var(--color-text-soft)' }}>{fmt(result.marginalSim)}</dd>
                </div>
              </dl>
            </Collapsible>

            <div style={{ padding: 'var(--space-3) var(--space-4) var(--space-4)', borderTop: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <p style={{ margin: 0, fontSize: '11px', lineHeight: 1.45, color: hasChanges ? 'var(--color-text-caption)' : 'var(--color-text-muted)' }}>
                {hasChanges ? `Siap disimpan · ${changedCount} model diubah.` : 'Ubah qty atau harga satu model untuk menyimpan.'}
              </p>
              <button
                type="button"
                className="sim-btn sim-btn--primary"
                data-action="simulasi:simpan"
                disabled={!hasChanges}
                aria-describedby="simpan-hint"
                onClick={startSave}
                style={{ minHeight: '40px', width: '100%', fontSize: '13px' }}
              >
                <iconify-icon icon="lucide:save" aria-hidden="true" style={{ fontSize: '15px' }}></iconify-icon>
                Simpan & bandingkan
              </button>
              <span id="simpan-hint" style={{ fontSize: '11px', color: 'var(--color-text-caption)', textAlign: 'center' }}>
                {hasChanges ? 'Hasil disimpan sebagai log baru.' : 'Nonaktif sampai ada perubahan qty atau harga.'}
              </span>
              <button type="button" className="sim-btn" onClick={resetAll} data-action="simulasi:reset-all" disabled={!hasChanges && !hasCustomRate} style={{ width: '100%' }}>
                Reset semua
              </button>
            </div>
          </section>

          <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-surface-muted)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-card)', fontSize: '11px', lineHeight: 1.5, color: 'var(--color-text-muted)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
              <span>Data dasar</span>
              <span style={{ fontWeight: 600, color: 'var(--color-text-soft)' }}>MP Maps Nov 2026</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3)', marginTop: '4px' }}>
              <span>Periode disimulasikan</span>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>{activeMonths} bulan · {currentPeriodLabel}</span>
            </div>
          </div>
        </aside>
      </div>

      <dialog
        ref={dialogRef}
        className="sim-dialog"
        aria-labelledby="save-dialog-title"
        onClose={() => setDialogOpen(false)}
        onCancel={(event) => {
          event.preventDefault()
          setDialogOpen(false)
        }}
      >
        <form onSubmit={confirmSave} style={{ display: 'flex', flexDirection: 'column' }} noValidate>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)', padding: 'var(--space-4) var(--space-6)', borderBottom: '1px solid var(--color-border)' }}>
            <div style={{ flex: 1 }}>
              <h2 id="save-dialog-title" className="text-body-lg" style={{ margin: 0, fontWeight: 600 }}>Simpan simulasi</h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--color-text-muted)' }}>{changedCount} model diubah · {currentPeriodLabel}</p>
            </div>
            <button type="button" className="sim-btn sim-btn--icon" aria-label="Tutup dialog" onClick={() => setDialogOpen(false)}>
              <iconify-icon icon="lucide:x" aria-hidden="true" style={{ fontSize: '16px' }}></iconify-icon>
            </button>
          </div>
          <div style={{ padding: 'var(--space-4) var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-control)', background: 'var(--color-surface-muted)', border: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Laba operasional simulasi</span>
              <strong style={{ fontSize: '14px', fontVariantNumeric: 'tabular-nums', color: result.opSim < 0 ? 'var(--color-danger-text)' : 'var(--color-text)' }}>{fmt(result.opSim)} <span style={{ fontWeight: 400, color: 'var(--color-text-muted)' }}>({fmtSigned(delta)})</span></strong>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="log-name" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-soft)' }}>Nama simulasi</label>
              <input
                ref={firstFieldRef}
                id="log-name"
                className="sim-input"
                value={logName}
                placeholder={autoName}
                onChange={event => setLogName(event.target.value)}
                aria-describedby="log-name-hint"
              />
              <p id="log-name-hint" style={{ margin: 0, fontSize: '11px', color: 'var(--color-text-caption)' }}>Opsional. Nama otomatis: “{autoName}”.</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="log-note" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-soft)' }}>Catatan</label>
              <textarea id="log-note" className="sim-input" rows={3} value={logNote} placeholder="Konteks perubahan, mis. kenaikan harga menyusul kurs" onChange={event => setLogNote(event.target.value)} style={{ resize: 'vertical', minHeight: '72px' }} />
            </div>
            {dialogError ? (
              <p role="alert" style={{ margin: 0, padding: '8px 10px', borderRadius: 'var(--radius-control-sm)', background: 'var(--color-danger-soft)', color: 'var(--color-danger-text)', fontSize: '12px' }}>{dialogError}</p>
            ) : null}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', padding: 'var(--space-3) var(--space-6)', borderTop: '1px solid var(--color-border)', background: 'var(--color-surface-muted)' }}>
            <button type="button" className="sim-btn" onClick={() => setDialogOpen(false)}>Batal</button>
            <button type="submit" className="sim-btn sim-btn--primary" data-action="simulasi:simpan-konfirmasi">
              Simpan & lihat perbandingan
            </button>
          </div>
        </form>
      </dialog>
    </main>
  )
}
```
