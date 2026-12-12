# Preset Zone Admin — Setup & Deployment

Preset Zone Admin is a dark-themed React + Vite administration panel backed by Firebase Authentication, Cloud Firestore, and Cloudinary unsigned uploads.

## Firebase

1. Register a web app in Firebase Console and configure the `VITE_FIREBASE_*` variables listed in `.env.example`.
2. Enable **Email/Password** under Firebase Authentication > Sign-in method, and create your admin account(s) manually in Firebase Console (there is no public signup page).
3. Add your Replit preview domain and Firebase Hosting domain (`https://<project-id>.web.app`) under Firebase Authentication > Settings > Authorized domains.
4. Create a Cloud Firestore database. The included `firestore.rules` allows authenticated admin users to read and write `categories` and `preset_packs`, while denying unauthenticated access.

## Cloudinary

Set `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` using an **unsigned** upload preset. Never place a Cloudinary API secret in browser-exposed `VITE_` variables. Before/After images upload as images and `.dng` preset files upload with `resource_type: "raw"`.

## Deploying to Firebase Hosting

From the workspace root:

- Deploy Hosting only: `pnpm run deploy:firebase`
- Deploy Hosting and Firestore rules: `pnpm run deploy:firebase:all`
