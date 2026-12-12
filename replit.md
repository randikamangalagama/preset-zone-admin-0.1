# Preset Zone Admin

A Firebase-backed admin panel for a photography preset library, built with React, Vite, Tailwind and Lucide.

## Run & Operate

- Managed workflow `artifacts/preset-zone-admin: web` — run the admin app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- App configuration and external provider setup: `artifacts/preset-zone-admin/SETUP.md`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- App: React + Vite + Tailwind CSS + Lucide Icons
- Authentication: Firebase Email/Password; administrator custom claim required
- Planned data: Firestore; planned file uploads: Cloudinary unsigned uploads
- The shared API/PostgreSQL scaffold is not used by this app.

## Where things live

- `artifacts/preset-zone-admin/` — admin frontend
- `artifacts/preset-zone-admin/SETUP.md` — Firebase account, claims, security rules and Cloudinary setup

## Architecture decisions

- Use the user's requested Firebase and Cloudinary services, not the scaffold's PostgreSQL or an alternative auth provider.
- Protect all admin routes with Firebase Email/Password authentication; there is no public sign-up page.
- Configuration presence is not proof of external connectivity. Never simulate successful authentication when configuration is absent.

## Product

Preset Zone Admin provides a dark-themed responsive admin shell, Firebase Email/Password authentication with admin-claim route protection, Firestore category management (add, rename, reorder, delete), preset pack publishing with real-time Cloudinary upload progress (before/after images and multiple `.dng` files), searchable preset management with Daily Free/Ad status toggling and deletion, and dashboard analytics (totals and top 5 most downloaded packs).

## User preferences

Use React, Vite, Tailwind CSS, Lucide Icons, Firebase (Auth & Firestore), and Cloudinary for file storage.

## Gotchas

- Restart/rebuild Vite after configuration changes.
- Firestore rules are supplied for review but are not automatically deployed; merge with any existing consumer-app rules.
- Never place Cloudinary API secrets or Firebase service-account keys in browser-exposed `VITE_` variables.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
