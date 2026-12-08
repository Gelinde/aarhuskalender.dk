---
name: how-we-work
description: >-
  Default working conventions for aarhuskalender.dk. Use on every task in this
  project, including Next.js App Router work, Vercel, Neon Postgres, Tailwind CSS,
  env vars, folder structure, and writing or reviewing code.
---

# How we work

We use Next.js on Vercel with Neon Postgres. We use the app router.

Auth is Neon managed Better Auth. Admin login still checks `ADMIN_EMAIL`.

All env vars required for the DB are in our .env.local file (`DATABASE_URL`). Auth also needs `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET`. Newsletter links need `NEWSLETTER_TOKEN_SECRET`. Calendar checks use `VERCEL_AI_GATEWAY` (Vercel AI Gateway). Cover uploads use `WORDPRESS_URL`, `WORDPRESS_USERNAME`, and `WORDPRESS_APPLICATION_PASSWORD`.

We use Tailwind css.

We use Lucide React icons.

We use Framer Motion when working with animations.

We structure our folder properly, and keep our code solid and simple.

You shouldn't start the browser and use that unless explicitly told to.

Don't add color classes to text unless explicitly asked. Body copy uses the default foreground; headings and strong elements are black via globals.css.

## Section spacing

Vertical space between page sections is `--section-space` (10rem), the same token as the space above `PageTitle`.

- Put `section-space` on a `<section>` (or the page container) for padding below it.
- Use `pt-section` / `pb-section` / `mt-section` when you need the same distance as a Tailwind spacing class.
- Do not mix this with one-off `pb-20`, `pt-32`, or similar. That token is the only section gap.
- Do not add both `section-space` on one block and `mt-section` on the next — you will double the gap.

## Element gap

Space between repeating items (cards, masonry columns, sliders, grids of the same component) is `--element-gap` (1rem).

- Use `gap-element` on the flex/grid/columns wrapper.
- Use `p-element` / `m-element` only if you need the same distance outside gap.
- Do not use `gap-4`, `gap-6`, or `gap-8` for those lists. Icon-and-label gaps inside a card or control can stay tight (`gap-1.5`, `gap-2`).
