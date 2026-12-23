# InoQR Frontend – Design System

## Overview

The InoQR design system provides reusable styles, theme settings and UI components to maintain a consistent appearance throughout the application.

It supports light and dark themes and provides reusable layout and interface components.

## Theme System

Theme styles are defined using CSS variables.

**Main source files:**
- `src/index.css`
- `tailwind.config.js`
- `index.html`

### Theme Tokens

The design system uses CSS variables for managing colors and visual styles.

Important color tokens include:

| Token | Purpose |
|---|---|
| `--ink` | Primary text color |
| `--ink-soft` | Secondary text color |
| `--muted` | Muted text |
| `--faint` | Subtle text |
| `--canvas` | Main background |
| `--canvas-soft` | Secondary background |
| `--field` | Input background |
| `--hairline` | Borders and separators |
| `--accent` | Primary accent color |
| `--accent-deep` | Deeper accent color |

Colors are defined as RGB triplets to support opacity modifiers.

### Light and Dark Themes

InoQR supports two visual themes:

- Light theme
- Dark theme

The dark theme uses the `.dark` class and `[data-theme="dark"]` selector to adjust the theme variables.

Components use theme-aware utilities such as:

- `bg-canvas`
- `text-ink`
- `border-hairline`

This helps maintain consistent colors without hardcoding theme-specific colors in individual components.

### Theme Preference Storage

The selected theme is stored in browser `localStorage` using:

`inoqr-theme`

A pre-paint script in `index.html` applies the saved theme before the page is displayed, helping prevent an incorrect theme from briefly appearing during page loading.

## Core Layout Primitives

The application uses reusable layout components to maintain consistent spacing and structure.

| Component | Purpose |
|---|---|
| Shell | Provides the main application layout |
| Card | Provides reusable content containers |
| GeneratorLayout | Organizes generator headers, editors and sidebars |
| OptionTile | Displays selectable configuration options |
| SegmentedControl | Provides grouped selection controls |
| Button | Provides reusable interactive buttons |
| Input | Provides reusable form input fields |

These components help maintain a consistent interface across different pages and features.

## Typography

The design system uses three typography styles:

| Style | Font | Usage |
|---|---|---|
| Display | DM Serif Display | Main headlines and expressive headings |
| Sans | Inter | Body text, buttons and UI elements |
| Mono | Roboto Mono | Technical labels and uppercase headings |

Display typography uses regular weight and tight line spacing. Sans typography is used for general interface content, while Mono is used for technical labels.

## Visual Styling

The design system uses consistent rounded corners and shadows.

| Element | Style |
|---|---|
| Cards | 24px border radius |
| Inputs | 8px border radius |
| Buttons and navigation pills | Fully rounded |
| Card shadows | `shadow-card` |
| Accent shadows | `shadow-pop` |

## Additional UI Components

Other reusable interface components include:

- `Button` – Primary, accent, secondary, ghost and outline variants.
- `Input` and `Textarea` – Form input components.
- `FieldError` – Displays form validation errors.
- `Pill` – Displays neutral, accent, success and warning labels.
- `Logo` – Reusable application logo.
- `ThemeToggle` – Allows users to switch themes.
- `Marquee` – Displays horizontally moving content.

## Motion and Interface Effects

The application uses reusable motion components to improve the user experience.

| Component | Purpose |
|---|---|
| MotionReveal | Reveals elements with viewport-based animations |
| Parallax | Creates scroll-based depth effects |
| CustomCursor | Provides custom cursor effects |
| QRRevealField | Creates the homepage QR scanner lens effect |
| ThinkingOrb | Displays generator loading animations |
| ScrollProgress | Displays page scroll progress |

Page transitions are also implemented through the application routing structure.

## Responsive Design

The interface follows a mobile-first responsive approach.

Key responsive features include:

- Responsive layouts and grids.
- Horizontally scrollable tab bars and card sections.
- Responsive spacing and component sizing.
- Device pixel ratio limits for QR canvases.
- Pausing offscreen canvas activity.
- Respecting `prefers-reduced-motion` accessibility settings.

## Source Code Reference

Important design system files:

```text
src/
├── index.css
├── styles/
├── components/
│   ├── ui/
│   └── layout/
└── assets/
    └── inoqr-logo.png

tailwind.config.js
index.html
```

