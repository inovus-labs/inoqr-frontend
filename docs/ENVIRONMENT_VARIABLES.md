# Environment Variables

## Overview

InoQR uses environment variables to configure the frontend application, backend API connection, dynamic QR short links, development server, and production build output.

For local development, use the `.env.example` file as a reference and create your own `.env` file in the project root.

**Important:** Do not commit private credentials, API secrets, or other sensitive values to the repository.

## Environment Variables Reference

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes | None | Base URL of the backend API server. |
| `VITE_FRONTEND_URL` | No | Current browser origin | Frontend homepage URL used as the initial template link in QR generators. |
| `VITE_RESOLVER_BASE_URL` | No | `${VITE_API_BASE_URL}/r` | Base URL used to generate dynamic QR short links. |
| `VITE_HOST` | No | Vite default | Host address for the Vite development server. |
| `BUILD_DIR` | No | `dist` | Directory where the production build is generated. |

## 1. Backend API Configuration

### `VITE_API_BASE_URL`

Specifies the base URL of the InoQR backend API.

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

- Required for frontend API communication.
- Used by the centralized API service.
- Replace the local URL with the appropriate backend URL when deploying.

If this variable is missing, the API service throws an error.

## 2. Frontend URL Configuration

### `VITE_FRONTEND_URL`

Specifies the frontend homepage URL used as the initial template link in QR generators.

```env
VITE_FRONTEND_URL=https://inoqr.example.com
```

- Optional.
- If configured, the application uses this URL.
- If not configured, the current browser origin is used.

For local development, this can usually remain unset.

## 3. Dynamic QR Resolver Configuration

### `VITE_RESOLVER_BASE_URL`

Specifies the base URL used when generating dynamic QR short links.

```env
VITE_RESOLVER_BASE_URL=https://qr.example.com/r
```

- Optional.
- Useful when dynamic QR codes should use a public short-link host.
- If not configured, the application uses `VITE_API_BASE_URL` followed by `/r`.

Generated short links follow this format:

```text
BASE_URL/slug/
```

The backend handles the `/r/{slug}/` route, redirects visitors to the destination, and records the scan.

## 4. Development Server Configuration

### `VITE_HOST`

Specifies the host address on which the Vite development server listens.

```env
VITE_HOST=127.0.0.1
```

- Optional.
- Read by `vite.config.ts`.
- If not configured, Vite uses its default host behavior.

## 5. Production Build Configuration

### `BUILD_DIR`

Specifies the output directory for the production build.

```env
BUILD_DIR=dist
```

- Optional.
- Defaults to `dist`.
- Configured through `vite.config.ts`.
- The build process clears the output directory before generating new files.

## Local Development Setup

1. Clone the repository.
2. Open the project directory in the terminal.
3. Create a `.env` file in the project root.
4. Add the required backend configuration.

Example:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000

# Optional frontend homepage URL
# VITE_FRONTEND_URL=https://inoqr.example.com

# Optional dynamic QR resolver URL
# VITE_RESOLVER_BASE_URL=https://qr.example.com/r

# Optional development server host
# VITE_HOST=127.0.0.1

# Optional production build directory
# BUILD_DIR=dist
```

5. Install dependencies:

```bash
npm install
```

6. Start the development server:

```bash
npm run dev
```

## Production Build

To generate a production build, run:

```bash
npm run build
```

By default, the generated files are placed in the `dist` directory. You can change this location using `BUILD_DIR`.

## Security Notes

- Never commit `.env` files containing private or sensitive information.
- Keep backend secrets and private credentials out of frontend environment variables.
- Only expose values through `VITE_` variables when they are safe to be included in client-side code.
- Use `.env.example` to document configuration without including secrets.

## Related Files

- `.env.example` – Example environment configuration.
- `src/services/api.ts` – Backend API configuration.
- `src/services/dynamic-store.ts` – Dynamic QR resolver configuration.
- `vite.config.ts` – Development server and build configuration.
- `src/vite-env.d.ts` – TypeScript environment variable declarations.
