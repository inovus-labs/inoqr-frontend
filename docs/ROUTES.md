# InoQR Frontend – Routes

## Overview

InoQR uses React Router for application navigation. Routes are defined in `src/App.tsx`.

The application includes public pages, authentication-related pages, dynamic QR management routes, and error handling.

## Public Routes

The following routes are publicly accessible:

| Route | Page | Description |
|---|---|---|
| `/` | Landing Page | Main InoQR homepage |
| `/create/static` | Static QR Generator | Creates and customizes static QR codes |
| `/create/dynamic` | Dynamic QR Studio | Interface for creating dynamic QR codes |
| `/contributors` | Contributors | Displays project contributors |
| `/privacy` | Privacy Policy | Displays privacy information |
| `/terms` | Terms and Conditions | Displays terms of service |
| `/cookies` | Cookie Policy | Displays cookie information |
| `/signin` | Sign In | Provides authentication entry point |

## Authentication and Dynamic Routes

| Route | Page / Component | Description |
|---|---|---|
| `/my-qrs` | My QR Dashboard | Provides access to the user's QR management area |
| `/r/:slug` | ShortLinkRedirect | Handles dynamic QR short-link redirection |

The `/my-qrs` route requires authentication.

The `/r/:slug` route uses a dynamic slug to identify and redirect a short link.

## Error Handling

InoQR supports error handling through the `error` query parameter.

When an error is passed through the URL, the application routes the user to the appropriate `ErrorPage`.

Supported error values:

| Error Parameter | Meaning |
|---|---|
| `authentication_failed` | Authentication could not be completed |
| `server_error` | A server-side error occurred |
| `qr_not_found` | The requested QR code could not be found |
| `forbidden` | Access to the requested resource is not permitted |
| `not_found` | The requested resource could not be found |

Example:

```text
/?error=authentication_failed
```

If no matching route or supported page is found, the application displays the `NotFoundPage` fallback.

## Route Metadata

InoQR uses the `RouteMeta` component to manage page metadata.

It supports:

- Setting a page-specific HTML `<title>`.
- Setting a canonical URL using `<link rel="canonical">`.

This helps maintain consistent page metadata and supports search engine indexing.

## Summary

The routing system provides:

- Public navigation across the main application pages.
- Authentication-related access to protected features.
- Dynamic short-link redirection.
- Centralized error handling.
- Page-specific titles and canonical URLs.

