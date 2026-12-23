# SEO and Deployment

## 1. Overview

This document describes the SEO configuration, build settings, and deployment workflow of the InoQR frontend.

The frontend is built using React, TypeScript, and Vite.

## 2. SEO Configuration

SEO settings are configured in the project's `index.html` file.

The HTML document should include:

- Page title
- Meta description
- Open Graph metadata for social media sharing
- Twitter Card metadata
- SoftwareApplication structured data using JSON-LD
- Google site verification metadata when a verification token is provided

These settings help search engines and social platforms understand and display the InoQR website.

## 3. Public SEO Files

The following files are used for search engine discovery and social sharing:

| File | Purpose |
|---|---|
| `public/robots.txt` | Provides crawling instructions to search engine bots |
| `public/sitemap.xml` | Lists public website URLs for search engines |
| `public/og-image.png` | Image used when sharing the website on supported social platforms |

The sitemap should contain valid public URLs. Private or authenticated application pages should not be treated as public SEO pages.

## 4. Vite Build Configuration

The Vite configuration is maintained in `vite.config.ts`.

The project uses the following environment variables:

| Variable | Purpose |
|---|---|
| `BUILD_DIR` | Controls the production build output directory |
| `VITE_HOST` | Controls the development server host |

The actual values should be taken from the project's environment configuration.

## 5. Development

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

## 6. Production Build

Create a production build:

```bash
npm run build
```

Run the production build locally for preview:

```bash
npm run preview
```

Check the build output and resolve any errors before deployment.

## 7. GitHub Actions Deployment

The project uses a GitHub Actions workflow for automated deployment.

The workflow should:

1. Start when the configured GitHub event occurs.
2. Check out the repository.
3. Set up the required Node.js version.
4. Install project dependencies.
5. Build the frontend.
6. Deploy the generated build output to the configured hosting platform.

The exact workflow file, deployment platform, secrets, and build output directory should be verified from the repository's `.github/workflows/` configuration.

## 8. Deployment Checklist

Before deploying:

- [ ] Confirm the production API URL.
- [ ] Confirm the frontend environment variables.
- [ ] Verify SEO metadata in `index.html`.
- [ ] Verify `robots.txt` and `sitemap.xml`.
- [ ] Confirm the Open Graph image exists.
- [ ] Run `npm run lint`.
- [ ] Run `npm run build`.
- [ ] Check the GitHub Actions workflow.
- [ ] Verify the deployed website and its API connection.

## 9. Important Notes

- Never commit private API keys, credentials, or secrets.
- Use GitHub Actions secrets for sensitive deployment configuration.
- Ensure production environment variables point to the correct services.
- Keep SEO metadata and sitemap URLs updated when public routes change.

## 10. Related Documentation

- `README.md`
- `ROUTES.md`
- `QR_CUSTOMIZATION.md`
- `BACKEND_INTEGRATION.md`
- `DESIGN_SYSTEM.md`
