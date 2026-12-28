# InoQR Frontend – Project Structure

## Overview

The InoQR frontend is a React application built with TypeScript and Vite.

The project follows a modular structure that separates application pages, reusable components, services, QR utilities, assets, styles, and type definitions.

This organization makes the codebase easier to understand, maintain, and extend.

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | User interface development |
| TypeScript | Static typing |
| Vite | Development server and build tool |
| React Router | Client-side routing |
| Tailwind CSS | Utility-first styling |
| Framer Motion | Animations and transitions |
| Lucide React | Icons |
| QR Code Styling | QR code customization |

## Root Directory

The main project directory contains:

```text
inoqr-frontend/
├── .github/
├── docs/
├── public/
├── src/
├── package.json
├── package-lock.json
├── index.html
├── vite.config.ts
└── tsconfig.json
```

Other generated or installed directories may include `dist/` and `node_modules/`.

## Source Directory

The `src/` directory contains the main application source code.

```text
src/
├── assets/
├── components/
├── data/
├── hooks/
├── lib/
├── pages/
├── services/
├── styles/
├── types/
├── App.tsx
├── index.css
├── main.tsx
└── vite-env.d.ts
```

### 1. assets/

Contains static assets used by the application.

Examples:

- `hero.png`
- `inoqr-logo.svg`
- `react.svg`
- `vite.svg`

### 2. components/

Contains reusable React components organized into functional groups.

| Folder | Purpose |
|---|---|
| `bg/` | Background components |
| `contributors/` | Contributor-related components |
| `layout/` | Navigation, footer and layout components |
| `motion/` | Animation and motion components |
| `qr/` | QR customization, preview and management components |
| `ui/` | Reusable interface components |

### 3. data/

Contains application data.

- `contributors.ts` – Contributor information.

### 4. hooks/

Contains custom React hooks.

- `useDebouncedValue.ts` – Custom debounced-value hook.

### 5. lib/

Contains QR code utilities and supporting logic.

Examples:

- `qr-art.ts`
- `qr-color.ts`
- `qr-encode.ts`
- `qr-export.ts`
- `qr-geometries.ts`
- `qr-logos.ts`
- `qr-motifs.ts`
- `qr-style-registry.ts`
- `qr-style.ts`

### 6. pages/

Contains page-level React components.

| File | Purpose |
|---|---|
| `LandingPage.tsx` | Landing page |
| `SignInPage.tsx` | Sign-in page |
| `StaticGeneratorPage.tsx` | Static QR generator |
| `DynamicGeneratorPage.tsx` | Dynamic QR generator |
| `MyQRsPage.tsx` | QR management page |
| `ContributorsPage.tsx` | Contributors page |
| `LegalPages.tsx` | Privacy, terms and cookie pages |
| `ErrorPage.tsx` | Error display |
| `NotFoundPage.tsx` | Unknown route fallback |
| `ShortLinkRedirect.tsx` | Short-link redirect page |

### 7. services/

Contains API communication and application service logic.

| File | Purpose |
|---|---|
| `api.ts` | Centralized API request handling |
| `auth.tsx` | Authentication state and operations |
| `analytics.ts` | QR analytics requests |
| `dynamic-store.ts` | Dynamic QR data operations |
| `folders.ts` | Folder management operations |
| `theme.tsx` | Theme context and state |

### 8. styles/

Contains shared design-system values.

- `tokens.ts` – Design tokens.

### 9. types/

Contains shared TypeScript definitions.

- `index.ts` – Shared type definitions.

## Application Entry Points

### main.tsx

The main entry point of the React application.

Responsibilities:

- Creates the React root.
- Imports the main App component.
- Loads global CSS.
- Renders the application using React StrictMode.

### App.tsx

The main application component.

Responsibilities:

- Configures React Router.
- Defines application routes.
- Provides authentication and theme contexts.
- Manages navigation and page layouts.
- Handles page transitions and scroll behavior.
- Updates page titles and canonical URLs.

## Development Commands

The following scripts are available in `package.json`.

| Command | Purpose |
|---|---|
| `npm run dev` | Starts the Vite development server |
| `npm run build` | Runs TypeScript build checks and creates a production build |
| `npm run lint` | Runs Oxlint |
| `npm run preview` | Previews the production build locally |

## Conclusion

The InoQR frontend uses a modular React and TypeScript structure.

Separating pages, components, services, QR utilities, styles and types helps developers navigate the project and understand where different responsibilities are implemented.