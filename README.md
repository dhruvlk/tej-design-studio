# TEJ DESIGN STUDIO  

Public website and content management panel for an architecture and interior design studio.
Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, GSAP and Supabase (Auth, Postgres, Storage).

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm run test:db` | Applies the migrations and seed to an in-process Postgres, then tests row level security and every admin form. Never touches the hosted database |
| `npm run test:e2e` | Playwright tests against the production build (run `npm run build` first) |

Set the environment variable `E2E_SUBMIT=1` to also send one real enquiry to the connected database.

## Environment

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key. Safe in the browser: access is decided by row level security |
| `NEXT_PUBLIC_SITE_URL` | Public address. Used for canonical links, the sitemap and links in emails |

No service-role or secret key is needed, and none should be added.

## Set up Supabase
The connected project already has the schema, security rules, storage bucket and starter content. For a new project:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --include-seed
```

If `db push` cannot start (some Windows security settings block its helper program), run each file in `supabase/migrations` in order and then `supabase/seed.sql`, using the SQL editor or `npx supabase db query --linked -f FILE`.

- `supabase/migrations/20261217000100_schema.sql`: tables, types and indexes
- `supabase/migrations/20261217000200_security.sql`: roles, row level security, rate-limited enquiry function, activity log and the `media` storage bucket
- `supabase/seed.sql`: starter content, marked `is_demo`. Safe to run twice

### Create the first admin

1. In the Supabase dashboard open **Authentication, Users, Add user**. Enter your email and a password, and tick **Auto Confirm User**.
2. Open the **SQL Editor** and run this with your email:

   ```sql
   update public.profiles set role = 'super_admin', is_active = true where email = 'you@example.com';
   ```
3. Sign in at `/admin/login`.

Add everyone else from **Users** in the panel. Accounts are inactive until a super admin switches them on, so an unexpected sign-up gets no access.

### Authentication settings

Under **Authentication, URL Configuration**:

- **Site URL**: your public address
- **Redirect URLs**: `http://localhost:3000/admin/**` and `https://YOUR-DOMAIN/admin/**`

Supabase's built-in email service is limited to a few messages an hour. Add your own SMTP provider before inviting a team.

## Roles

| | Editor | Admin | Super Admin |
|---|---|---|---|
| Create, edit and publish content, upload images | Yes | Yes | Yes |
| Delete content and images | | Yes | Yes |
| Enquiries, pages, navigation, settings | | Yes | Yes |
| Users and activity log | | | Yes |

Roles are checked in the page, again in every server action, and finally by the database.

## Deploy to Vercel

1. Push this folder to a Git repository and import it in Vercel.
2. Add the three environment variables, with `NEXT_PUBLIC_SITE_URL` set to the live address.
3. Deploy, then add the live address to the Supabase authentication settings above.

Public pages are cached for five minutes and refresh at once when something is saved in the panel.

## Before going live

- Replace the starter content. Items marked **Sample** in the panel are invented: projects, clients, testimonials, team members and figures on the About page.
- Replace the placeholder phone, email, addresses and social links in **Settings** and **Pages, Contact**.
- The photographs in `public/demo` are stock images from Unsplash. Sources are listed in `docs/demo-photos.json`. Some show real buildings by other designers, so do not present them as the studio's work.

## Where things are

| Path | Contents |
|---|---|
| `src/app/(site)` | Public pages |
| `src/app/admin` | Panel and sign-in |
| `src/lib/admin/resources.ts` | One definition per content type. It drives the list, form, validation and save |
| `src/lib/admin/page-fields.ts` | Editable fields of each page, and the settings form |
| `src/lib/admin/*actions.ts` | Server actions, each with its own permission check |
| `src/proxy.ts` | Session refresh and sign-in redirect |

Next.js is pinned to 16.4.6 because Windows Smart App Control blocked the 16.5.3 compiler on the machine this was built on. Upgrade when that no longer applies.
