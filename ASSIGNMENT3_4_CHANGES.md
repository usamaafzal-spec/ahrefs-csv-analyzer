# Assignment 3 & 4 update notes

The existing Ahrefs CSV Analyzer has been extended in-place. The CSV parser/scoring logic, MongoDB integration, Vercel deployment setup, and n8n webhook route have been retained.

## Assignment 3
- Registration page: name, contact number, email, password, confirm password.
- Server-side Zod validation and duplicate-email check.
- Passwords are stored as bcrypt hashes (never plaintext).
- Login verifies the stored hash and issues a 7-day JWT.
- JWT is stored in browser localStorage for the assignment and also set as an HttpOnly cookie for server-side protection.
- `/` redirects to `/login` or `/dashboard` according to the session.
- `/dashboard` and `/dashboard/records` require a valid session.
- Project/keyword/report APIs are authenticated and scoped to the signed-in account.

## Assignment 4
Four MongoDB collections act as the assignment tables:
1. `users`
2. `projects`
3. `keywords`
4. `reports`

Open **Manage 4 Database Tables** from the dashboard or visit `/dashboard/records`. Each table has Update and Delete actions. The UI supports editing profile fields, project name/category, keyword metrics, and report title. Deleting a project removes its related keyword and report documents. Deleting the account removes that user's own data.

## New required environment variable
Add `JWT_SECRET` (random value, at least 32 characters) to `.env.local` and Vercel Environment Variables. Redeploy Vercel after adding it.

## First run after update
1. Add `JWT_SECRET` locally and in Vercel.
2. Push these updated source files to GitHub and redeploy.
3. Visit the site, register, then log in.
4. Upload the sample CSV again once to create owner-linked project/keyword/report records.
5. Open **Manage 4 Database Tables** and test Update/Delete.

## Validation performed in this environment
- `npm run test:score`: passed.
- TypeScript/TSX syntax transpilation: 28 files parsed with zero syntax errors.
- Full `npm run typecheck` could not complete because npm dependency installation hit DNS/network errors (`EAI_AGAIN`); rerun `npm install` and `npm run typecheck` on the development laptop before pushing.
