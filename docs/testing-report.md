# Testing report, 17 December 2026

| Check | Result |
|---|---|
| TypeScript, ESLint, production build | Pass |
| Database tests (`npm run test:db`) | 22 of 22 pass, on an in-process Postgres with the real migrations |
| End-to-end tests (`npm run test:e2e`) | 23 of 23 pass on the production build, plus one live enquiry run separately, which passed |
| Hosted Supabase | Connected. Migrations and starter content applied. Public reads work, and private reads, changes and uploads with the public key are refused |

**Database tests** cover row level security for visitors, inactive accounts, editors, admins and super admins; the enquiry rate limit; protection of the last super admin; and, for every admin form, that each field has a column, all starter content validates and the result can be saved by the right role.

**End-to-end tests** load 10 pages at 375, 430, 768, 1280, 1440 and 1920 pixels, checking for sideways scrolling, broken images, missing alt text, content stuck hidden and console errors. They also cover every internal link, both menus, the slider, filters, the image viewer, form validation, SEO tags, the sitemap, sign-in errors, forged sessions and the redirect on all 19 admin routes.

**Admin screens** were rendered at 1440, 768 and 375 pixels on a temporary page with public starter content (since removed). Reordering, drag and drop, the text editor, galleries, dialogs and the mobile menu worked. Every save, publish, delete and reorder was refused while signed out.

## Signed-in test on the hosted project, 18 December 2026

Run in the browser as a super admin, using items named "ZZ Test" that were deleted afterwards.

| Area | Result |
|---|---|
| All 29 admin pages and filters load | Pass |
| Category: validation, automatic slug, create, edit, reorder, hide, delete | Pass |
| Project: gallery with reorder, rich text, Layout B, draft, preview, publish, unpublish, delete | Pass |
| Blog post: tag, related article, publish, delete | Pass |
| Public site updates straight after each change (page, list, filter, sitemap) | Pass |
| Typed `<script>` in rich text is shown as plain text | Pass |
| Image upload to Storage, edit description, use in a form | Pass |
| A text file renamed to .png is refused | Pass |
| Deleting an image that is in use is blocked; deleting an unused one removes the file from Storage | Pass |
| Enquiry: search, status change, internal note, delete | Pass |
| Settings and homepage content save with no change to the public page | Pass |
| Activity log records each change | Pass |

Fixed during this test: a refused delete now shows its reason inside the confirmation dialog.

## Not tested

Adding a user, changing a password and the password reset email. These create accounts, change credentials or send email, so they are left for the owner to try.
