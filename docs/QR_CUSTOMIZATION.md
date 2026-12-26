# InoQR Frontend – QR Customization

## Overview

InoQR provides a shared QR customization system for both static and dynamic QR generators.

The customization system separates QR code data (payload) from its visual appearance (design). The renderer combines both to generate the final QR code.

The shared customization system is implemented using `QRCustomization` and the QR rendering utilities.

## QR Code Rendering

InoQR uses two QR rendering libraries:

| Library | Purpose |
|---|---|
| `qrcode.react` | MiniQR previews |
| `qr-code-styling` | Main styled QR code rendering |

The main renderer is `StyledQRCode`.

A custom SVG post-draw process is implemented in:

`src/lib/qr-art.ts`

This process applies additional artwork to the generated QR code.

## Style System

The QR style system is organized into the following modules:

| File | Responsibility |
|---|---|
| `qr-style-registry.ts` | Registers available QR styles |
| `qr-style.ts` | Builds QR styling options |
| `qr-geometries.ts` | Defines module geometries |
| `qr-motifs.ts` | Defines additional QR artwork and motifs |

The system supports:

- 21 module geometries.
- 15 eye border styles.
- 16 eye center styles.
- Custom foreground gradients using an angle and color stops.
- Solid color overrides for foreground, eye borders, eye centers and built-in logos.

### Color Customization

The following properties control QR appearance:

| Property | Purpose |
|---|---|
| `foregroundColor` | Main QR module color |
| `eyeBorderColor` | QR eye border color |
| `eyeCenterColor` | QR eye center color |
| `builtinLogoColor` | Built-in logo color |
| `fgGradient` | Foreground gradient configuration |

Gradients support configurable angles and color stops.

## Logo Support

Logo functionality is implemented in:

`src/lib/qr-logos.ts`

The application provides:

- 10 built-in Lucide vector logo tiles.
- Custom PNG, JPG and WebP image uploads.
- Maximum upload size of 2 MB.
- Transparent PNG support.

Uploaded transparent PNG logos are preserved in both static and dynamic QR generation.

## Static QR Payload Types

Static QR payload encoding is handled by:

`src/lib/qr-encode.ts`

The supported content types are:

| Type | Description |
|---|---|
| URL | Website or web address |
| Text | Plain text content |
| Wi-Fi | Wireless network details |
| vCard | Contact information |
| Email | Email address and message details |
| SMS | Phone number and text message |

## QR Code Export

QR export functionality is implemented in:

`src/lib/qr-export.ts`

Supported export formats include:

| Format | Description |
|---|---|
| PNG | Raster QR code image |
| SVG | Scalable vector QR code |
| Transparent PNG | PNG image with transparent background |

The export utilities support downloading customized QR codes.

## Shared Customization System

Both static and dynamic QR generators use the shared customization system.

This provides consistent QR appearance and styling across the application.

The customization system allows the QR design to be managed independently from its encoded data.

## Source Code Reference

Important implementation files:

```text
src/
├── types/
│   └── QRCustomization
├── components/
│   └── qr/
│       └── StyledQRCode
└── lib/
    ├── qr-encode.ts
    ├── qr-export.ts
    ├── qr-style.ts
    ├── qr-style-registry.ts
    ├── qr-geometries.ts
    ├── qr-motifs.ts
    ├── qr-art.ts
    └── qr-logos.ts
```

