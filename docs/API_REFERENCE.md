# InoQR Frontend – API Reference

## Overview

The InoQR frontend communicates with the backend through a centralized API service.

The API service is responsible for:

- Constructing backend request URLs.
- Sending authenticated HTTP requests.
- Including session cookies.
- Handling request timeouts.
- Parsing JSON responses.
- Converting backend errors into frontend API errors.

The API implementation is primarily located in:

```text
src/services/
├── api.ts
├── auth.tsx
├── analytics.ts
├── dynamic-store.ts
├── folders.ts
└── theme.tsx
```

The `theme.tsx` file manages local theme preferences and does not make backend API requests.

## API Configuration

The backend URL is configured through the `VITE_API_BASE_URL` environment variable.

Example `.env` configuration:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

The frontend removes trailing slashes from the configured API URL.

If `VITE_API_BASE_URL` is missing, the application throws an error during API service initialization.

### Related Environment Variables

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend API origin |
| `VITE_FRONTEND_URL` | Optional frontend homepage URL |
| `VITE_RESOLVER_BASE_URL` | Optional public short-link resolver origin |

## Authentication and Session Management

Authentication is implemented in `src/services/auth.tsx`.

InoQR supports Google and GitHub OAuth authentication.

All requests made through `apiFetch()` include browser credentials using:

```typescript
credentials: "include"
```

This allows the browser to send the backend's HttpOnly session cookie.

### Authentication Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET (redirect) | `/api/v1/auth/login/google/` | Starts Google OAuth login |
| GET (redirect) | `/api/v1/auth/login/github/` | Starts GitHub OAuth login |
| GET | `/api/v1/auth/me/` | Retrieves the current user's profile |
| POST | `/api/v1/auth/logout/` | Signs out the current user |
| DELETE | `/api/v1/auth/account/` | Deletes the current user's account |

### Authentication Behaviour

- Google and GitHub login use full-page browser navigation.
- The login URL includes a `return_to` parameter.
- The frontend initially checks the current session using `/api/v1/auth/me/`.
- An unsuccessful or missing session is treated as a signed-out state.
- The authentication provider exposes the user profile and authentication methods through React context.
- The initial authentication loading state has a six-second fallback.

### User Response Mapping

The frontend maps the backend user profile into the following structure:

```typescript
interface User {
  name: string;
  email: string;
  avatar: string;
  imageUrl: string | null;
  provider: string;
}
```

The avatar initials are generated from the user's name.

## Dynamic QR Code API

Dynamic QR operations are implemented in `src/services/dynamic-store.ts`.

The backend stores QR metadata, destination URLs, folder associations and customization settings.

### Dynamic QR Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/qrs/` | Lists dynamic QR codes |
| POST | `/api/v1/qrs/` | Creates a dynamic QR code |
| PATCH | `/api/v1/qrs/{id}/` | Updates QR information or customization |
| DELETE | `/api/v1/qrs/{id}/` | Deletes a QR code |
| POST | `/api/v1/qrs/logo/` | Uploads a custom QR logo |
| PATCH | `/api/v1/qrs/move/{id}/` | Moves a QR code to a folder |
| POST | `/api/v1/qrs/bulk-delete/` | Deletes multiple QR codes |
| PATCH | `/api/v1/qrs/bulk-move/` | Moves multiple QR codes |

### Listing QR Codes

The listing endpoint supports pagination and filtering.

Example:

```text
GET /api/v1/qrs/?page=1&page_size=100
```

Supported query parameters:

| Parameter | Description |
|---|---|
| `page` | Page number (default: 1) |
| `page_size` | Number of records per page (maximum: 100) |
| `folder_id` | Filters QR codes by folder |
| `root_only` | Filters QR codes belonging to Root |
| `search` | Searches QR codes by name |

The frontend does not send `root_only=true` when `folder_id` is provided because the backend treats these parameters as mutually exclusive.

### Creating a QR Code

The creation endpoint accepts:

```typescript
interface CreateQrInput {
  name: string;
  destination: string;
  folderId?: string | null;
  design?: QrDesign | null;
}
```

The frontend sends the following JSON structure:

```json
{
  "name": "My Website",
  "destination": "https://example.com",
  "folder_id": null,
  "design": null
}
```

The backend generates the actual QR slug.

QR names are trimmed and limited to 100 characters before submission.

### Updating a QR Code

The update endpoint uses the HTTP PATCH method.

Supported fields include:

- `name`
- `destination`
- `design`

The dedicated move endpoint must be used to change `folder_id`. The regular QR update endpoint does not accept that field.

### Uploading a QR Logo

The logo upload endpoint accepts a multipart form-data request.

```text
POST /api/v1/qrs/logo/
```

The uploaded file is sent using the `file` form field.

The frontend expects a response containing:

```json
{
  "logo_url": "https://example.com/path/to/logo.png"
}
```

The returned URL is used when configuring the QR design.

### Bulk Operations

Bulk delete:

```text
POST /api/v1/qrs/bulk-delete/
```

Bulk move:

```text
PATCH /api/v1/qrs/bulk-move/
```

The frontend sends an `items` array containing QR identifiers.

The bulk operations limit the submitted items to 100 per request.

## Folder Management API

Folder operations are implemented in `src/services/folders.ts`.

Folders help users organize their dynamic QR codes.

### Folder Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/folders/?page=1&page_size=100` | Lists folders |
| POST | `/api/v1/folders/` | Creates a folder |
| PATCH | `/api/v1/folders/{id}/` | Renames a folder |
| DELETE | `/api/v1/folders/{id}/` | Deletes a folder |

### Creating a Folder

The frontend sends:

```json
{
  "name": "Marketing"
}
```

Folder names are trimmed and limited to 100 characters.

Empty folder names are rejected before sending the request.

### Folder Response Structure

The backend folder response is mapped into this frontend structure:

```typescript
interface QRFolder {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  qrCount: number;
  totalScans: number;
}
```

The frontend converts missing QR counts and scan totals into zero.

### Deleting a Folder

According to the folder service documentation, deleting a folder also deletes its associated QR codes and their scan history.

QR codes belonging to Root are unaffected.

## QR Analytics API

Analytics operations are implemented in `src/services/analytics.ts`.

### Analytics Endpoint

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/analytics/{qrId}/?days={days}` | Retrieves scan analytics for a QR code |

The `qrId` parameter identifies the QR code.

The `days` parameter specifies the analytics period and defaults to 30.

Example:

```text
GET /api/v1/analytics/example-id/?days=30
```

### Analytics Response Structure

```typescript
export interface DailyScan {
  date: string;
  count: number;
}

export interface QrAnalytics {
  qr_id: string;
  total_scans: number;
  period_days: number;
  daily_scans: DailyScan[];
}
```

Example response based on the frontend interface:

```json
{
  "qr_id": "example-id",
  "total_scans": 100,
  "period_days": 30,
  "daily_scans": [
    {
      "date": "2026-12-01",
      "count": 10
    },
    {
      "date": "2026-12-02",
      "count": 15
    }
  ]
}
```

## Dynamic QR Short Links

Dynamic QR short-link generation is handled by the `shortUrl()` function in `src/services/dynamic-store.ts`.

The generated URL follows this structure:

```text
{resolver-base}/{slug}/
```

The resolver base is taken from `VITE_RESOLVER_BASE_URL` when configured. Otherwise, the frontend uses the backend API origin followed by `/r`.

The backend handles the short-link redirect through:

```text
GET /r/{slug}/
```

The backend issues the redirect and records the scan.

## API Request Handling

All JSON API requests are handled through the shared `apiFetch()` function in `src/services/api.ts`.

### Request Features

- Automatically constructs the backend URL.
- Includes session cookies with `credentials: "include"`.
- Adds the JSON content type when appropriate.
- Does not override multipart form-data content types.
- Uses `AbortController` to limit requests to 15 seconds.
- Supports external abort signals.
- Parses JSON responses.
- Handles HTTP 204 responses without a response body.

### Example Usage

```typescript
const result = await apiFetch("/api/v1/qrs/", {
  method: "GET"
});
```

For requests with a JSON body:

```typescript
const result = await apiFetch("/api/v1/qrs/", {
  method: "POST",
  body: JSON.stringify({
    name: "My QR",
    destination: "https://example.com"
  })
});
```

## Error Handling

API errors are represented by the custom `ApiError` class.

```typescript
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string>;
}
```

The frontend expects the backend's standard error envelope:

```json
{
  "error": {
    "code": "STRING_CODE",
    "message": "Human-readable error message",
    "details": {}
  }
}
```

### Error Helper Functions

| Function | Purpose |
|---|---|
| `isUnauthorized()` | Identifies HTTP 401 or `UNAUTHORIZED` errors |
| `isForbidden()` | Identifies HTTP 403 or `FORBIDDEN` errors |
| `isNotFound()` | Identifies HTTP 404 or `NOT_FOUND` errors |
| `isConflict()` | Identifies HTTP 409 or `CONFLICT` errors |
| `isValidationError()` | Identifies HTTP 422, HTTP 413 or `VALIDATION_ERROR` errors |
| `errorMessage()` | Returns a human-readable error message |

### Network Errors and Timeouts

If the backend cannot be reached, the frontend creates an `ApiError` with the code:

```text
NETWORK_ERROR
```

If the request exceeds the 15-second timeout, the frontend creates an error with the code:

```text
TIMEOUT
```

The HTTP status is set to `0` for these client-side errors.

### HTTP 204 Response

When the backend returns:

```text
204 No Content
```

`apiFetch()` resolves to `undefined`.

## Security and Request Considerations

- Authentication is handled through HttpOnly session cookies.
- Every request made through `apiFetch()` includes browser credentials.
- Mutating requests require the request Origin/Referer to match the backend's configured `FRONTEND_URL`, according to the API service comments.
- The frontend does not manually manage the session cookie.
- Uploaded QR logos are sent as multipart form-data.
- Environment configuration should not contain committed secrets.

## Source Files

The API reference is based on the following frontend implementation files:

| File | Responsibility |
|---|---|
| `src/services/api.ts` | Shared API client and error handling |
| `src/services/auth.tsx` | Authentication and session management |
| `src/services/dynamic-store.ts` | Dynamic QR code operations |
| `src/services/folders.ts` | Folder management |
| `src/services/analytics.ts` | QR scan analytics |
| `src/services/theme.tsx` | Local theme management; no backend API calls |

For exact backend request and response specifications, consult the corresponding documentation in the InoQR backend repository.