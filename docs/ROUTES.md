# InoQR Frontend – Routes

## Overview

InoQR uses React Router for application navigation. Routes are defined in `src/App.tsx`.

The application includes public pages, authentication-related access control, dynamic QR short-link redirection, error handling, and route metadata.

## Public Routes

The following routes are available without requiring an authenticated session:

| Route | Page | Description |
|---|---|---|
| `/` | Landing Page | Main InoQR homepage |
| `/create/static` | Static QR Generator | Creates and customizes static QR codes |
| `/create/dynamic` | Dynamic QR Studio | Interface for creating dynamic QR codes |
| `/contributors` | Contributors | Displays project contributors |
| `/privacy` | Privacy Policy | Displays privacy information |
| `/terms` | Terms and Conditions | Displays terms of service |
| `/cookies` | Cookie Policy | Displays cookie information |
| `/signin` | Sign In | Provides the authentication entry point |

### Sign-In Route Protection

The `/signin` route is wrapped in the `RequireAnon` component.

- Users who are not signed in can access the sign-in page.
- Users who are already signed in are redirected to `/`.

## Authentication and Dynamic Routes

| Route | Page / Component | Description |
|---|---|---|
| `/my-qrs` | My QR Dashboard | Provides access to the user's QR management area |
| `/r/:slug` | ShortLinkRedirect | Handles dynamic QR short-link redirection |

The `/my-qrs` route is intended for QR management.

The `/r/:slug` route uses a dynamic slug to identify and redirect a short link.

## Error Handling

InoQR displays errors through the `ErrorPage` component.

Error information can be passed through the `error` query parameter or supplied by application components.

Example:

```text
/?error=authentication_failed
```

Error codes are normalized to uppercase, and spaces or hyphens are converted to underscores before matching.

### Supported Error Codes

| Error Code | Description |
|---|---|
| `AUTHENTICATION_FAILED` | Sign-in was cancelled or could not be verified |
| `SERVER_ERROR` | The sign-in service encountered a problem |
| `QR_NOT_FOUND` | The requested QR code could not be found |
| `UNAUTHORIZED` | The user's session has expired or authentication is required |
| `FORBIDDEN` | The user does not have permission to access the resource |
| `NOT_FOUND` | The requested resource or page could not be found |
| `METHOD_NOT_ALLOWED` | The requested action is not allowed |
| `CONFLICT` | A QR code or folder name is already in use |
| `VALIDATION_ERROR` | The submitted request contains invalid fields |
| `INTERNAL_SERVER_ERROR` | An unexpected server-side error occurred |
| `NETWORK_ERROR` | The application cannot reach the backend server |

Unknown error codes display a generic error message.

The error page may provide a sign-in or retry action depending on the error type.

If no matching application route is found, the application displays the `NotFoundPage` fallback.

## Route Metadata

InoQR uses the `RouteMeta` component in `src/App.tsx` to manage page metadata.

It supports:

- Setting a page-specific HTML `<title>`.
- Setting a canonical URL using `<link rel="canonical">`.

Metadata is maintained using the `ROUTE_META` configuration.

This helps maintain consistent page metadata and supports search engine indexing.

## Summary

The routing system provides:

- Navigation across the main application pages.
- Sign-in access control for authenticated users.
- Dynamic short-link redirection.
- Centralized error handling.
- A fallback page for unknown routes.
- Page-specific titles and canonical URLs.
