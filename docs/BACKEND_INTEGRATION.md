# InoQR Frontend – Backend Integration

## Overview

The InoQR frontend communicates with the InoQR backend through REST API endpoints.

The integration handles authentication, dynamic QR code management, folder operations, analytics, logo uploads and short-link redirection.

The frontend and backend communicate using HTTP requests and JSON responses.

The backend documentation and current implementation are the source of truth for API behavior.

## 1. API Configuration

All API requests are handled through:

`src/services/api.ts`

The API client uses:

- `credentials: "include"` for cookie-based authentication.
- `VITE_API_BASE_URL` as the API origin.
- Standard backend error response parsing.

### Environment Configuration

| File | Variable | Example value |
|---|---|---|
| Backend `.env` | `FRONTEND_URL` | `http://127.0.0.1:5173` |
| Backend `.env` | `API_BASE_URL` | `http://127.0.0.1:8000` |
| Frontend `.env` | `VITE_API_BASE_URL` | `http://127.0.0.1:8000` |
| Frontend `.env.example` | `VITE_API_BASE_URL` | `http://127.0.0.1:8000` |

`VITE_RESOLVER_BASE_URL` is optional. If it is not configured, short-link resolution uses the API base URL.

### Important Configuration Notes

- `FRONTEND_URL` must match the actual browser origin.
- For local development, use the same hostname consistently, such as `127.0.0.1`.
- The backend checks the request `Origin` and `Referer` headers for mutation requests.
- An incorrect origin can result in a `403 FORBIDDEN` response.
- In production, `API_BASE_URL` must use the public backend origin because resolver URLs are derived from it.

## 2. Authentication Integration

Authentication is implemented in:

`src/services/auth.tsx`

The frontend uses cookie-based authentication.

The authentication service supports:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/auth/login/google/` | Starts Google authentication |
| GET | `/api/v1/auth/login/github/` | Starts GitHub authentication |
| GET | `/api/v1/auth/me/` | Retrieves the authenticated user |
| POST | `/api/v1/auth/logout/` | Logs out the user |
| DELETE | `/api/v1/auth/account/` | Deletes the user account |

### Authentication Bootstrap

The application performs a non-blocking authentication check using:

`GET /api/v1/auth/me/`

While authentication is loading:

- The navbar displays a loading skeleton.
- The application shell renders immediately.
- The entire application does not need to wait for authentication initialization.

### Cookie Authentication

Session authentication uses cookies.

| Environment | Cookie |
|---|---|
| Production | `__Host-inoqr_session_id` |
| Development | `inoqr_session_id` |

Production cookies use `Secure` and `SameSite=None`.

Development cookies use `SameSite=Lax` with `Secure=false` in DEBUG mode.

## 3. Dynamic QR Code Integration

Dynamic QR operations are implemented in:

`src/services/dynamic-store.ts`

The service handles:

- Creating QR codes.
- Retrieving QR codes.
- Updating QR details and designs.
- Deleting QR codes.
- Searching and paginating QR records.
- Moving QR codes between folders.
- Bulk moving and deleting QR codes.
- Uploading QR logos.

### QR API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/qrs/` | Retrieve QR codes |
| POST | `/api/v1/qrs/` | Create a QR code |
| GET | `/api/v1/qrs/{id}/` | Retrieve a specific QR code |
| PATCH | `/api/v1/qrs/{id}/` | Update a QR code |
| DELETE | `/api/v1/qrs/{id}/` | Delete a QR code |
| PATCH | `/api/v1/qrs/move/{id}/` | Move a QR code |
| POST | `/api/v1/qrs/bulk-delete/` | Delete multiple QR codes |
| PATCH | `/api/v1/qrs/bulk-move/` | Move multiple QR codes |

### QR Response Mapping

The frontend converts backend QR responses into its internal `DynamicLink` structure.

| Backend field | Frontend field |
|---|---|
| `id` | `id` |
| `name` | `name` |
| `slug` | `slug` |
| `destination` | `destination` |
| `folder_id` | `folderId` |
| `resolver_url` | `resolverUrl` |
| `total_scans` | `scans` |
| `created_at` | `createdAt` |
| `updated_at` | `updatedAt` |
| `design` | `custom` |

The `custom` field contains the QR customization settings.

## 4. QR Design Persistence and Logo Uploads

The backend stores QR customization information in the `design` JSONB field of the QR record.

The frontend uses two mapping functions:

- `toQrDesign` – Converts frontend customization data into the backend design format.
- `fromQrDesign` – Converts backend design data into frontend customization data.

Uploaded QR logos are handled through:

`POST /api/v1/qrs/logo/`

The backend provides the uploaded logo URL through `logoUrl`.

The frontend hydrates the customization data from the backend `design` field when QR records are retrieved.

## 5. Folder Management

Folder operations are implemented in:

`src/services/folders.ts`

The folder service supports:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/folders/` | Retrieve folders |
| POST | `/api/v1/folders/` | Create a folder |
| GET | `/api/v1/folders/{id}/` | Retrieve a folder |
| PATCH | `/api/v1/folders/{id}/` | Update a folder |
| DELETE | `/api/v1/folders/{id}/` | Delete a folder |

### Folder Response Mapping

| Backend field | Frontend field |
|---|---|
| `id` | `id` |
| `name` | `name` |
| `qr_count` | `qrCount` |
| `total_scans` | `totalScans` |
| `created_at` | `createdAt` |
| `updated_at` | `updatedAt` |

Deleting a folder also deletes its QR codes and their scan history. QR codes in the root folder are unaffected.

## 6. Analytics Integration

Analytics requests are handled through:

`src/services/analytics.ts`

Endpoint:

`GET /api/v1/analytics/{qr_id}/?days=`

The `days` parameter controls the analytics period.

Supported values range from 1 to 365 days. The default period is 30 days.

## 7. Short-Link Resolution

Short-link redirection is handled by:

`src/pages/ShortLinkRedirect.tsx`

Endpoint:

`GET /r/{slug}/`

The slug identifies the dynamic QR code.

The accepted slug format is:

- Letters: A–Z and a–z.
- Numbers: 0–9.
- Length: 1–25 characters.

Invalid or unavailable slugs can redirect users to:

`/?error=qr_not_found`

## 8. API Error Handling

The backend uses a standard error response structure:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description",
    "details": {}
  }
}
```

The frontend parses this structure through `src/services/api.ts` and displays the backend error message.

### Standard Error Codes

| Status | Error code | Meaning |
|---|---|---|
| 401 | `UNAUTHORIZED` | Authentication required |
| 403 | `FORBIDDEN` | Access denied |
| 404 | `NOT_FOUND` | Resource not found |
| 405 | `METHOD_NOT_ALLOWED` | HTTP method not allowed |
| 409 | `CONFLICT` | Resource conflict |
| 422 | `VALIDATION_ERROR` | Invalid request data |
| 500 | `INTERNAL_SERVER_ERROR` | Server error |

The frontend also handles `NETWORK_ERROR` for client-side network failures.

### Error Page Behavior

`src/pages/ErrorPage.tsx` provides dedicated error pages.

`src/App.tsx` handles error query parameters and routes users to the error page.

The My QR dashboard also handles errors:

- `403` displays an error page.
- `404` displays an inline error with a refresh action.
- `409` and `422` display inline error messages.
- Server and network errors display appropriate error information.

## 9. Data Validation and Constraints

The backend enforces user-specific validation rules.

### QR Code Names

- Required.
- Minimum length: 1 character.
- Maximum length: 100 characters.
- Leading and trailing whitespace is trimmed.
- Names must be unique per user within each folder, including the root folder.
- Duplicate names are checked without case sensitivity.
- Duplicate names return `409 CONFLICT`.

### Folder Names

- Minimum length: 1 character.
- Maximum length: 100 characters.
- Leading and trailing whitespace is trimmed.
- Folder names must be unique per user, without case sensitivity.

### Pagination and Search

| Parameter | Constraint |
|---|---|
| `page_size` | 1–100, default 10 |
| `search` | Maximum 100 characters |
| Search behavior | Case-insensitive substring search |

Search checks QR names, slugs and destinations.

### Bulk Operations

- Accept between 1 and 100 UUIDs.
- Duplicate IDs are deduplicated.
- Operations are all-or-nothing.

### Other Constraints

- `days` for analytics must be between 1 and 365.
- `folder_id` and `root_only` cannot be used together.
- This combination returns `422` validation error.

## 10. Browser Storage

The frontend stores the selected theme using:

`inoqr-theme`

This value is stored in browser `localStorage`.

QR history and QR designs are not stored locally as a substitute for backend persistence. Dynamic QR data is managed through the backend. Static QR history is browser-local.

## 11. Important Product Decisions

### Static QR Codes

Static QR generation is a client-side feature.

It does not require user login or backend storage.

### Dynamic QR Codes

Dynamic QR codes use backend services for persistence, management and short-link resolution.

### Pause and Active Status

The current backend does not support a pause or active status field for dynamic QR codes.

Printed QR codes cannot be paused through the current implementation.

## 12. Source Code Reference

Important frontend integration files:

```text
src/
├── services/
│   ├── api.ts
│   ├── auth.tsx
│   ├── dynamic-store.ts
│   ├── folders.ts
│   └── analytics.ts
└── pages/
    └── ShortLinkRedirect.tsx
```

## 13. Verification

The documented integration has been checked against the supplied latest backend reference.

The reported verification includes:

- Production build.
- OAuth login and authentication checks.
- Logout and account deletion.
- QR creation and updates.
- Duplicate-name validation.
- Search and root-folder filtering.
- Single and bulk move/delete operations.
- Folder counts and cascading deletion.
- Wrong-origin rejection.
- Error-page handling.
- Short-link resolution and analytics.

Full runtime verification requires the backend environment, database and OAuth credentials.

---

**Project:** InoQR Frontend  
**Integration:** InoQR Backend