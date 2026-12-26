# InoQR Frontend

## Overview

InoQR is a QR code generation platform that supports static and dynamic QR codes. The frontend provides the user interface for QR creation, customization, account access, and QR code management.

This repository contains the frontend application of InoQR.

## Technology Stack

The frontend is built using the following technologies:

| Technology | Purpose |
|---|---|
| React 19 | User interface development |
| TypeScript | Type-safe development |
| Vite | Development server and build tool |
| Tailwind CSS | Styling and responsive layouts |
| React Router | Application routing |
| Framer Motion | UI animations |
| qr-code-styling | Styled QR code generation |
| qrcode.react | QR code previews |

## Prerequisites

- Node.js
- npm
- Git

## Installation

Clone the repository:

```bash
git clone https://github.com/inovus-labs/inoqr-frontend.git
```

Navigate to the project directory:

```bash
cd inoqr-frontend
```

Install dependencies:

```bash
npm install
```

## Environment Configuration

The project uses environment variables defined in `.env.example`.

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend API base URL |
| `VITE_RESOLVER_BASE_URL` | QR resolver base URL |
| `VITE_FRONTEND_URL` | Frontend application URL |
| `VITE_HOST` | Development server host |
| `BUILD_DIR` | Production build output directory |

Configure these variables according to the deployment environment.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Creates the production build |
| `npm run lint` | Runs code linting using oxlint |
| `npm run preview` | Previews the production build locally |

## Running the Project

Start the development server:

```bash
npm run dev
```

Build the application:

```bash
npm run build
```

Run the linter:

```bash
npm run lint
```

Preview the production build:

```bash
npm run preview
```

## Project Documentation

Additional technical documentation is available in the `docs/` directory:

- [Routes](ROUTES.md)
- [QR Customization](QR_CUSTOMIZATION.md)
- [Backend Integration](BACKEND_INTEGRATION.md)
- [Design System](DESIGN_SYSTEM.md)
- [SEO and Deployment](SEO_AND_DEPLOY.md)

---

**Project:** InoQR Frontend  
**Organization:** Inovus Labs IEDC