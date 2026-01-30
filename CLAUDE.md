# CLAUDE.md - AI Assistant Guide for HW-Inscription

## Project Overview

**Evolucare - Patient Enrollment** is a healthcare application built with Angular 21 that provides a modal interface for healthcare professionals to manage patient enrollment for scheduled activities. It features a streamlined interface for adding and removing participants, with support for both activity-centric and patient-centric enrollment views.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Production build
npm run build

# Preview production build
npm run preview
```

## Technology Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Angular | 21.1.0 | Core framework (zoneless change detection) |
| TypeScript | 5.8.2 | Language |
| RxJS | 7.8.2 | Reactive programming |
| Tailwind CSS | latest | CSS framework (available) |
| Vite | 6.2.0 | Development bundler |

## Project Structure

```
/home/user/HW-Inscription/
├── index.html                    # Entry point with design tokens & import maps
├── index.tsx                     # Angular bootstrap with French locale
├── package.json                  # Dependencies and npm scripts
├── tsconfig.json                 # TypeScript configuration
├── angular.json                  # Angular CLI configuration
├── metadata.json                 # AI Studio project metadata
├── README.md                     # Setup instructions
└── src/
    ├── app.component.ts          # Root component with state management
    ├── app.component.html        # Root template
    ├── app.component.css         # Root styles
    └── components/
        ├── enrollment-modal/     # Patient enrollment modal interface
        │   ├── enrollment-modal.component.ts
        │   ├── enrollment-modal.component.html
        │   └── enrollment-modal.component.css
        ├── agenda/               # Weekly calendar view
        │   ├── agenda.component.ts
        │   ├── agenda.component.html
        │   └── agenda.component.css
        └── date-range-picker/    # (currently unused)
            └── ...
```

## Key Components

### AppComponent (`src/app.component.ts`)
- **Role:** Root orchestrator managing modal visibility and state
- **State:** Uses Angular signals for reactive state management
- **Features:** Tracks view mode (patient-centric vs activity-centric), manages selected activity

### EnrollmentModalComponent (`src/components/enrollment-modal/`)
- **Role:** Modal interface for managing patient enrollment
- **Features:**
  - Patient search/filter by name
  - Toggle patient enrollment status
  - Recurring activity support with enrollment scopes
  - Change tracking for modifications
  - Focus patient section (patient-centric view)
- **Mock Data:** Contains 60 patient records with realistic healthcare data

### AgendaComponent (`src/components/agenda/`)
- **Role:** Weekly calendar view for activity scheduling
- **Features:**
  - 7-day week view with hourly slots (6am-8pm, 30-min intervals)
  - Event visualization with color coding
  - Recurring event support
  - Week navigation
  - Dual view mode toggle

## Key Interfaces

```typescript
interface Patient {
  id: number;
  lastName: string;
  firstName: string;
  name: string;
  gender: 'M' | 'F';
  birthDate: string;
  room: string;
  sector: string;
  service: string;
  responsibleDoctor: string;
  alerts: { icon: string; color: string; tooltip: string }[];
  isEnrolled: boolean;
}

interface Activity {
  name: string;
  date: string;
  time: string;
  start: Date;
  capacity: number;
  isRecurring: boolean;
  recurrenceEndDate?: string;
}

type EnrollmentScope =
  | { type: 'this_event_only' }
  | { type: 'this_and_future'; endCondition: { type: string; ... } }
```

## Code Conventions

### Angular Patterns
- **Standalone Components:** All components use `standalone: true`
- **Change Detection:** OnPush strategy throughout for performance
- **Zoneless Mode:** Application bootstraps with zoneless change detection
- **Signal-based State:** Use `signal()`, `computed()`, and `effect()` for reactivity
- **Modern Input/Output:** Use `input()` and `output()` functions (Angular 17+ syntax)

### File Organization
- Each component has its own directory with `.ts`, `.html`, and `.css` files
- Template and styles are separate files (not inline)
- Path alias `@/*` maps to root directory

### Styling
- Component-specific CSS files
- CSS custom properties (design tokens) defined in `index.html`
- BEM-like class naming for components

### Localization
- **French locale** is registered at bootstrap
- Date/time formatting uses `'fr-FR'` locale
- UI labels are in French (healthcare domain terms)

## Design System

### Color Palette (CSS Custom Properties)
```css
--indigo-deep: #3F51B5      /* Primary */
--indigo-soft: #E8EAF6      /* Primary light */
--text-primary: #1A1C29     /* Main text */
--text-secondary: #64748b   /* Secondary text */
--border-color: #e2e8f0     /* Borders */
--error-text: #D32F2F       /* Error state */
--success-text: #166534     /* Success state */
```

### Common CSS Classes
- `.modal-backdrop`, `.modal-content`, `.modal-header`, `.modal-body`, `.modal-footer`
- `.patient-card`, `.patient-list`, `.patient-row`
- `.search-container`, `.form-input`
- `.btn`, `.btn-primary`, `.btn-outline`, `.btn-icon`
- `.agenda-container`, `.calendar-grid`, `.event-item`

## Development Guidelines

### When Adding New Components
1. Create a new directory under `src/components/`
2. Use standalone component pattern with OnPush change detection
3. Use signals for internal state management
4. Follow existing naming conventions (kebab-case directories, PascalCase classes)
5. Import common Angular modules directly in component

### When Modifying State
1. Use Angular signals (`signal()`) for reactive state
2. Use `computed()` for derived state
3. Emit events via `output()` for parent communication
4. Avoid direct property mutations

### When Adding Styles
1. Use component-specific CSS files
2. Reference design tokens from `index.html`
3. Follow existing class naming patterns
4. Use CSS Grid for layouts where appropriate

## Important Files

| File | Purpose |
|------|---------|
| `index.html` | Design tokens, CDN imports, HTML entry |
| `index.tsx` | Angular bootstrap, locale registration |
| `angular.json` | Build configuration, dev server (port 3000) |
| `tsconfig.json` | TypeScript config with path aliases |

## Testing

**Current Status:** No testing infrastructure is set up.

When implementing tests:
- Consider Jest or Angular's built-in Karma
- Test files should be named `*.spec.ts`
- Focus on component behavior and signal state changes

## Common Tasks

### Running Development Server
```bash
npm run dev
# Opens at http://localhost:3000
```

### Building for Production
```bash
npm run build
# Output in ./dist directory
```

### Adding a New Patient Field
1. Update the `Patient` interface in `enrollment-modal.component.ts`
2. Update mock data array in the same file
3. Update template to display new field

### Adding a New Activity
1. Update mock data in `agenda.component.ts`
2. Ensure `Activity` interface has all required fields

## Notes for AI Assistants

1. **French Context:** This is a French healthcare application. UI text and domain terms are in French.

2. **Mock Data:** All data is mocked - no backend API integration exists yet.

3. **Angular 21:** Uses latest Angular features including zoneless change detection and signal-based reactivity.

4. **CDN Imports:** Angular and RxJS are loaded via CDN (esm.sh) in `index.html`.

5. **No Tests:** Be cautious when refactoring as there are no automated tests to catch regressions.

6. **Unused Component:** `date-range-picker` component exists but is currently unused (leftover from previous feature).

7. **Recent Changes:** The latest commit introduced patient-centric enrollment view - a significant refactor affecting multiple components.
