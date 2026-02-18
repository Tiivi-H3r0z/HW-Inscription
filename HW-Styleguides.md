
# HW-Styleguides: WebDPI Design System

## 1. Introduction
WebDPI is a Hospital Management Software designed with an **Enterprise UX** philosophy. It merges high-density legacy data needs with a modern aesthetic. The system is optimized for health professionals who need to scan large amounts of data quickly (high information density).

**Core Principles:**
- **High Density:** Maximizing vertical and horizontal screen real estate.
- **Readability:** No uppercase styling for labels; strictly sentence/title case.
- **Precision:** Tight 32px height foundations for interactive elements.
- **Clarity:** Strong primary color usage (#3F51B5) with functional semantic colors.

---

## 2. Foundations

### Colors

**Primary Palette**
- **Indigo Deep:** `#3F51B5` (Primary Brand, Active States, Headers)
- **Indigo Soft:** `#E8EAF6` (Backgrounds for icons, light accents)

**Neutral Palette**
- **Text Primary:** `#1A1C29` (Headings, Main Content)
- **Text Secondary:** `text-slate-500` (Labels, Meta data)
- **Text Placeholder:** `text-slate-400`
- **Borders:** `border-slate-200`
- **Backgrounds:** `#F3F4F6` (App Background), `bg-white` (Cards, Inputs)

**Semantic Palette**
- **Error:** `#D32F2F` (Text), `#FFEBEE` (Backgrounds)
- **Success:** Green variants (used in Badges)
- **Warning:** Amber/Orange variants (used in Badges)

### Typography
*Font Family defaults to the system sans-serif stack (Inter/Roboto equivalent).*

**Scale**
- **Headings:** `text-xl` (Section Headers), `text-lg`
- **Body:** `text-sm` (Standard reading), `text-xs` (Dense tables, buttons)
- **Micro:** `text-[11px]` (Labels, Meta), `text-[10px]` (Tooltips, Caps/Badges)

**Rules**
- **No Uppercase:** Avoid `uppercase` transform. Use Sentence Case or Title Case for all headers, buttons, and labels to improve scanning speed.

### Spacing & Dimensions
- **Standard Input Height:** `32px` (`h-8`) - *Strict Rule*
- **Standard Button Height:** `32px` (`h-8`) - *Strict Rule*
- **Touch Targets:** Minimized for mouse-first dense interfaces, but accessible.
- **Corner Radii:**
    - Inputs/Selects: `rounded-[6px]`
    - Cards/Containers: `rounded-[8px]`
    - Buttons/Badges: `rounded-[4px]` or `rounded-[6px]` depending on context.

---

## 3. Components

### Buttons
**Golden Rule:** All interactive button elements MUST adhere to the following specifications to ensure application-wide consistency. It is recommended to use a base `.hw-btn` class and apply modifiers for variants.

**Core Anatomy & Sizing (Base Style):**
- **Height:** **Strictly 32px.**
- **Layout:** Use `display: flex`, `align-items: center`, `justify-content: center`. This is mandatory for proper icon and text alignment.
- **Typography:**
    - `font-size: 12px`
    - `font-weight: 600` (semibold)
    - **No `uppercase`**. Use sentence case.
- **Spacing:**
    - `padding`: `0 14px` (horizontal).
    - `border-radius`: `6px`.
- **Interaction:** Smooth `transition` on all properties.

**Icon Usage:**
- **Size:** Icons inside buttons MUST be **14px x 14px**.
- **Spacing:** When an icon is present with text, a `gap` of `8px` (`0.5rem`) is required between the icon and the text.

**Variants (Modifier Classes):**
- **Primary (`.hw-btn-primary`):**
    - **Usage:** For the main call-to-action in a view (e.g., "Confirm", "Add", "Save").
    - **Style:** `background-color: var(--indigo-deep)`, `color: white`.
    - **Hover:** `filter: brightness(1.1)`.

- **Outline (`.hw-btn-outline`):**
    - **Usage:** For secondary actions (e.g., "Cancel", "Close").
    - **Style:** `background-color: white`, `color: var(--text-primary)`, `border: 1px solid var(--border-color)`.
    - **Hover:** `background-color: var(--app-bg)`.

- **Icon-Only (`.hw-btn-icon`):**
    - **Usage:** For tertiary actions, often in tables or tight spaces (e.g., Delete, Edit).
    - **Size:** Can be smaller, e.g., **28px x 28px** or **32px x 32px** square.
    - **Padding:** None. The flex properties will center the `14px` icon.
    - **Style:** Transparent or white background, `color: var(--text-secondary)`.
    - **Hover:** `background-color: var(--indigo-soft)`, `color: var(--indigo-deep)`.

### Inputs & Forms
- **Style:** Gray background `#F3F4F6` or White with `border-slate-200`.
- **Focus:** `ring-2 ring-[#3F51B5]` (Indigo ring).
- **Labels:** `text-[11px]` font-semibold, `text-slate-500`.
- **Density:** 
    - Text areas: `min-h-[80px]`.
    - Suffix/Prefix: Integrated absolute positioning.
- **Validation:** 
    - Error state: `ring-[#D32F2F]`, red icon, red helper text.

### Data Display (Tables)
- **Header:** Sticky, `bg-slate-50`, `text-[10px]`, font-bold, `text-slate-500`.
- **Rows:** `hover:bg-blue-50/50` interaction.
- **Cell Padding:** `px-3 py-1.5` (Dense).
- **Typography:** `text-xs` for cell content.
- **Actions:** Visible on hover (Ghost buttons).

### Navigation (Tabs)
- **Line Style:** `border-b-2 border-[#3F51B5]` for active state, `text-[#3F51B5]`.
- **Pill Style:** `bg-white` active with shadow, gray background container.

### Filtering (FilterBar)
- **Structure:** Top row (Search + Primary Filters) + Bottom row (Active Chips).
- **Search:** `w-64` standard width.
- **Active Filters:** Badge with `X` icon, `variant="secondary"`.
- **Layout:** `border-b border-slate-200`, `bg-white`.

### Feedback
- **Tooltips:** `bg-[#1A1C29]` (Dark), `text-white`, `text-[10px]`, sharp arrow.
- **Alerts:** Inline `rounded-[4px]`, `text-xs` font-semibold.
    - Info: Blue-50 bg, Blue-800 text.
    - Error: Red-50 bg, Red-800 text.

---

## 4. Usage Guidelines
1. **Vertical Density:** Always prefer `text-xs` and `h-8` components for "Worklist" or "Data Grid" views.
2. **Color Meaning:** Use Indigo `#3F51B5` strictly for navigation, primary actions, and active states. Do not use it for decoration only.
3. **Forms:** Group related fields (e.g., Weight/Height) horizontally to save vertical space.
4. **Lists:** Use sticky headers for any list exceeding 10 items.
