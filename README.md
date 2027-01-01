# TRINITY

A mobile-first personal life management and astrology PWA.

## Current foundation
- Date-based daily records with previous/next day navigation.
- Time ledger, japa counter, fitness check-in, water tracking, finance entries, meal/protein log and daily reflection.
- Birth-details form for future personalized astrology calculations.
- Local browser storage and offline app-shell caching.
- Installable PWA manifest and app icon.

## Run locally
Serve this folder over localhost (service workers require localhost or HTTPS), or deploy it as a static site.

## Deploy with Cloudflare Pages
Create a Pages project connected to this GitHub repository. Use None for framework preset, leave build command empty, and set build output directory to / (repository root).

## Data and privacy
Daily records are stored in this browser's localStorage. They do not automatically sync between devices and can be lost if browser site data is cleared. Export/restore and encrypted backup are planned before relying on this for important records.

## Astrology accuracy
The current Astro page collects birth details but deliberately does not generate predictions. A verified ephemeris, timezone handling, ayanamsa and calculation settings must be integrated before personalized transit or dasha output is shown.
