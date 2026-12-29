# CI/CD and Quality Assurance Guide

## Overview

The InoQR frontend uses GitHub Actions to automate build verification and deployment.

The workflow configuration is located at:

```text
.github/workflows/cd.yml
```

The workflow is named `CD` and contains two jobs:

1. **Verify** – Installs dependencies, runs linting, and builds the frontend.
2. **Deploy** – Deploys the frontend to the server after verification succeeds.

## Workflow Triggers

The workflow runs in the following situations:

- When code is pushed to the `main` branch.
- When a user manually starts the workflow using GitHub Actions.

The workflow does not currently define a `pull_request` trigger.

## Verification Job

The `verify` job runs on an Ubuntu environment.

It performs the following steps:

### 1. Checkout Code

GitHub Actions checks out the repository code using the checkout action.

### 2. Set Up Node.js

The workflow uses Node.js version 22.

It also enables npm dependency caching.

### 3. Install Dependencies

The workflow runs:

```bash
npm ci
```

This installs dependencies using the versions recorded in `package-lock.json`.

### 4. Run Lint

The workflow runs:

```bash
npm run lint
```

This uses Oxlint to check the frontend source code for supported code-quality issues.

### 5. Build the Frontend

The workflow runs:

```bash
npm run build
```

The build command executes TypeScript project build checks followed by the Vite production build.

The deployment job proceeds only when the verification job succeeds.

## Deployment Job

The `deploy` job depends on the successful completion of `verify`.

It runs only when the repository is:

```text
inovus-labs/inoqr-frontend
```

This condition prevents the deployment job from running in forks.

### SSH Deployment

The deployment job connects to the deployment server using SSH.

It uses the following GitHub Actions secrets:

| Secret | Purpose |
|---|---|
| `VPS_HOST` | Deployment server hostname or address |
| `VPS_USER` | SSH username |
| `VPS_PORT` | SSH port |
| `VPS_SSH_KEY` | Private SSH deployment key |
| `VPS_KNOWN_HOSTS` | Trusted SSH host information |

The workflow prepares the SSH configuration and executes:

```bash
/opt/inoqr/deploy/deploy-frontend.sh
```

The deployment script runs on the server.

The workflow uses strict SSH host-key checking.

## Available Development Commands

The frontend provides the following npm scripts:

| Command | Description |
|---|---|
| `npm run dev` | Starts the Vite development server. |
| `npm run lint` | Runs Oxlint. |
| `npm run build` | Runs TypeScript build checks and creates a production build. |
| `npm run preview` | Starts a local server to preview the production build. |

## Manual Quality Checks

Developers can perform basic quality checks locally before submitting changes.

### Install Dependencies

```bash
npm ci
```

### Run Lint

```bash
npm run lint
```

### Run Production Build

```bash
npm run build
```

### Preview the Production Build

After a successful build:

```bash
npm run preview
```

These commands help identify linting issues and build errors before changes are pushed.

## Automated Testing Status

The current frontend package configuration does not define an `npm test` script.

No automated test files using the standard `.test.ts`, `.test.tsx`, `.spec.ts`, or `.spec.tsx` naming patterns were found during the documentation review.

Therefore, the current GitHub Actions workflow verifies the frontend through linting and production builds rather than a configured automated unit-test suite.

## Workflow Concurrency

The workflow uses a concurrency group named:

```text
deploy-frontend
```

The configuration sets `cancel-in-progress` to `false`, so an in-progress deployment workflow is not cancelled by a newer run in the same group.

## Security Considerations

- Deployment credentials are supplied through GitHub Actions secrets.
- Private SSH keys should not be committed to the repository.
- SSH host-key checking is enabled.
- Deployment runs only from the original InoQR frontend repository.

Never include actual secret values in documentation, source code, or commit messages.

## Related Files

| File | Purpose |
|---|---|
| `.github/workflows/cd.yml` | GitHub Actions CI/CD workflow |
| `package.json` | npm scripts and project dependencies |
| `package-lock.json` | Locked dependency versions |
| `vite.config.ts` | Vite configuration |
| `tsconfig.json` | TypeScript project configuration |
| `.oxlintrc.json` | Oxlint configuration |

## Summary

The InoQR frontend uses GitHub Actions to automate verification and deployment.

The verification stage installs dependencies, checks code quality, and creates a production build. After successful verification, the deployment stage connects to the configured server through SSH and executes the frontend deployment script.