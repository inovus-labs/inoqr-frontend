# Error Handling

## Overview

InoQR uses a centralized error-handling system to manage backend API errors, network failures, authentication issues, and invalid requests.

The frontend provides consistent error messages and appropriate actions to help users understand and recover from errors.

The main error-handling implementation is located in:

- `src/services/api.ts`
- `src/pages/ErrorPage.tsx`
- `src/App.tsx`
- `src/services/auth.tsx`

## 1. API Error Handling

InoQR uses a centralized API service in `src/services/api.ts`.

The `apiFetch()` function handles HTTP requests and processes backend responses.

Its responsibilities include:

- Sending authenticated requests using session cookies.
- Setting request headers.
- Handling JSON request and response data.
- Applying a request timeout.
- Detecting HTTP errors.
- Converting backend errors into `ApiError` objects.

### ApiError Class

The application uses a custom `ApiError` class.

It contains:

| Property | Description |
|---|---|
| `status` | HTTP response status code. |
| `code` | Backend error code. |
| `message` | Human-readable error message. |
| `details` | Optional field-level error details. |

This allows frontend components to identify and handle different API errors.

## 2. API Error Detection

The API service provides helper functions to identify common errors.

| Function | Purpose |
|---|---|
| `isUnauthorized()` | Checks whether the session is missing or invalid. |
| `isForbidden()` | Checks whether the request is forbidden. |
| `isNotFound()` | Checks whether the requested resource exists. |
| `isConflict()` | Checks for duplicate resource conflicts. |
| `isValidationError()` | Checks for validation errors and oversized uploads. |
| `errorMessage()` | Extracts a human-readable error message. |

These functions help components respond to specific error conditions without repeatedly checking status codes.

## 3. Supported API Errors

The frontend recognizes the following common API errors:

| Error | HTTP Status | Description |
|---|---:|---|
| `UNAUTHORIZED` | 401 | No valid authentication session. |
| `FORBIDDEN` | 403 | The request is not permitted. |
| `NOT_FOUND` | 404 | The requested resource does not exist. |
| `CONFLICT` | 409 | A QR code or folder name already exists in the same scope. |
| `VALIDATION_ERROR` | 422 | Request data failed validation. |
| Oversized upload | 413 | The uploaded content exceeds the accepted size. |

The frontend also handles additional HTTP errors through the generic `ApiError` mechanism.

## 4. Network Errors and Timeouts

The API service handles network failures and requests that take too long.

### Network Errors

When the frontend cannot reach the backend, it throws an `ApiError` with:

- Code: `NETWORK_ERROR`
- Status: `0`

The user receives the message:

> Could not reach the InoQR server. Check your connection and try again.

### Request Timeouts

Every API request has a 15-second timeout.

If a request exceeds this limit, the API service throws:

- Code: `TIMEOUT`
- Status: `0`

The user receives the message:

> The request timed out. Please try again.

## 5. Backend Response Handling

The frontend expects backend errors in the following structure:

```json
{
  "error": {
    "code": "STRING_CODE",
    "message": "Human-readable error message",
    "details": {}
  }
}
```

When an API request fails, the frontend:

1. Reads the response body.
2. Attempts to parse the JSON response.
3. Extracts the error code, message, and details.
4. Creates an `ApiError` object.
5. Makes the error available to the calling component.

If the response is not valid JSON, the API service falls back to a generic HTTP error code and the available status text.

A successful `204 No Content` response returns `undefined`.

## 6. Error Message Handling

The `errorMessage()` function converts different error types into readable messages.

It follows this behavior:

1. If the error is an `ApiError`, its message is returned.
2. If the error is another JavaScript `Error`, its message is returned.
3. For unknown error types, a fallback message is returned:

> Something went wrong. Please try again.

This helps maintain consistent error messages throughout the frontend.

## 7. Full-Page Error Handling

InoQR uses a shared `ErrorPage` component located at:

`src/pages/ErrorPage.tsx`

It displays an error label, title, description, and available recovery actions.

### Supported Error Page Codes

| Error Code | User-Facing Meaning |
|---|---|
| `AUTHENTICATION_FAILED` | Sign-in didn't complete. |
| `SERVER_ERROR` | Something broke on the server side. |
| `QR_NOT_FOUND` | The requested QR code doesn't exist. |
| `UNAUTHORIZED` | The user's session has expired. |
| `FORBIDDEN` | Access is forbidden. |
| `NOT_FOUND` | The requested page doesn't exist. |
| `METHOD_NOT_ALLOWED` | The requested action isn't supported. |
| `CONFLICT` | The QR code or folder name is already taken. |
| `VALIDATION_ERROR` | The request contains invalid information. |
| `INTERNAL_SERVER_ERROR` | An unexpected server error occurred. |
| `NETWORK_ERROR` | The frontend cannot reach the server. |

Error codes are normalized before matching, so lowercase and hyphen-separated forms can also be recognized.

Unknown error codes display a general error message.

## 8. Error Recovery Actions

The ErrorPage component provides different actions depending on the error type.

### Back Home

A Back home link is always displayed and navigates to the homepage.

### Sign In

Authentication-related errors can display a Sign in button that navigates to `/signin`.

### Try Again

Retryable errors display a Try again button.

- If a retry callback is provided, it is executed.
- Otherwise, the current page is reloaded.

Not every error displays a retry button.

## 9. OAuth and Resolver Error Redirects

The backend OAuth and resolver endpoints can redirect users to the frontend with an error query parameter.

Example:

```text
https://qr.inovuslabs.org/?error=AUTHENTICATION_FAILED
```

The handling flow is:

1. The backend redirects the browser to the frontend.
2. `App.tsx` reads the `error` query parameter.
3. The error code is passed to the shared `ErrorPage` component.
4. The corresponding error information is displayed.

This provides a consistent error screen for backend redirect failures.

## 10. Component-Level Error Handling

Some frontend components handle errors locally instead of displaying the full-page error screen.

Examples include:

- `DynamicGeneratorPage.tsx` – Displays dynamic QR form errors.
- `AnalyticsDialog.tsx` – Displays analytics request errors.
- `MyQRsPage.tsx` – Handles forbidden and missing-resource errors and displays appropriate feedback.

The components use the shared API error utilities to process these errors.

## 11. Authentication and Security

The API service uses HttpOnly session cookies for authenticated requests.

Important behaviors include:

- API requests include session cookies using `credentials: "include"`.
- Mutating requests must satisfy the backend's Origin/Referer checks.
- Unauthorized errors can indicate an invalid or expired session.
- Forbidden errors can indicate permission or CSRF-related failures.

The frontend uses these error conditions to provide appropriate feedback.

## Related Files

- `src/services/api.ts` – Centralized API requests and error utilities.
- `src/pages/ErrorPage.tsx` – Shared full-page error display.
- `src/App.tsx` – Route and query-string error handling.
- `src/services/auth.tsx` – Authentication-related error handling.
- `src/pages/MyQRsPage.tsx` – QR management error handling.
- `src/pages/DynamicGeneratorPage.tsx` – Dynamic QR form error handling.
- `src/components/qr/AnalyticsDialog.tsx` – Analytics error handling.