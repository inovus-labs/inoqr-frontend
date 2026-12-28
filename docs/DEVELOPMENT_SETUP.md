# InoQR Frontend – Development Setup

## Overview

This guide explains how to set up the InoQR frontend development environment on your local machine.

It covers the required software, repository cloning, dependency installation, environment configuration, running the development server, and troubleshooting common issues.

## Prerequisites

Before starting, make sure you have installed:

- **Node.js** – JavaScript runtime.
- **npm** – Package manager included with Node.js.
- **Git** – Version control system.
- **Visual Studio Code** (recommended) – Code editor.
- A modern web browser.

To verify Node.js and npm installation, run:

```bash
node --version
npm --version
```

To verify Git installation:

```bash
git --version
```

## 1. Clone the Repository

Clone the InoQR frontend repository:

```bash
git clone https://github.com/inovus-labs/inoqr-frontend.git
```

Navigate into the project directory:

```bash
cd inoqr-frontend
```

If you are working from your own fork, use your fork's repository URL instead.

## 2. Install Dependencies

Install the project dependencies:

```bash
npm install
```

This command reads `package.json` and installs the packages required by the project.

## 3. Configure Environment Variables

The frontend requires an API base URL to communicate with the backend.

Create a `.env` file in the project root.

Add:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Replace the URL with the appropriate backend address when using a different environment.

Refer to `.env.example` for the available environment configuration.

**Important:** Never commit `.env` files containing local configuration or secrets to Git.

## 4. Start the Development Server

Run:

```bash
npm run dev
```

Vite starts the local development server.

Open the URL displayed in the terminal, usually:

```text
http://localhost:5173/
```

The development server supports hot module replacement, so changes to supported files appear in the browser during development.

## 5. Build the Project

To check the TypeScript project and create a production build, run:

```bash
npm run build
```

The generated production files are placed in the `dist` directory.

## 6. Run the Linter

To check the project using its configured linter, run:

```bash
npm run lint
```

Review any reported issues before submitting changes.

## 7. Preview the Production Build

After creating a production build, run:

```bash
npm run preview
```

Vite serves the generated build locally for preview.

## Available npm Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build the project |
| `npm run lint` | Run Oxlint |
| `npm run preview` | Preview the production build |

## Troubleshooting

### Missing VITE_API_BASE_URL

If the application reports that `VITE_API_BASE_URL` is required:

1. Check whether `.env` exists in the project root.
2. Confirm that it contains `VITE_API_BASE_URL`.
3. Save the file.
4. Restart the Vite development server.

### Port Already in Use

If the development port is already occupied:

- Stop the other development server, or
- Allow Vite to select another available port.

### Dependencies Not Found

If packages are missing, run:

```bash
npm install
```

### Changes Not Appearing

Try restarting the development server and refreshing the browser.

## Next Steps

After completing the setup:

1. Explore the `src` directory.
2. Read `PROJECT_STRUCTURE.md`.
3. Review `ROUTES.md` to understand application navigation.
4. Read `API_REFERENCE.md` to understand frontend API communication.
5. Read `CONTRIBUTING.md` before submitting contributions.

## Additional Documentation

- [Project Structure](./PROJECT_STRUCTURE.md)
- [Routes](./ROUTES.md)
- [API Reference](./API_REFERENCE.md)
- [Contributing Guidelines](../CONTRIBUTING.md)

---

**Happy Developing with InoQR!**
