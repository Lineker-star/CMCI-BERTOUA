# Architecture

## Overview

```
Visitor ──► Hostinger (static HTML, images, .htaccess)
   │
   └──────► Supabase (PostgreSQL + row-level security, Auth, Storage)
                 ▲
GitHub Actions ──┴─ tests ► migrations ► build ► FTPS upload to Hostinger
```

- **Next.js static export.** Every page is ready-made HTML: fast on mobile networks, readable by search engines, and it runs on any Hostinger plan without Node.js.
- **Content appears twice.** Pages are built with the database content of the moment, then the browser asks Supabase for the current rows. An edit in the admin is visible at once; the nightly rebuild refreshes the HTML that search engines read.
- **Fallback.** Without a reachable database, pages show the content in `src/lib/content.ts`. Forms then say that sending failed and offer WhatsApp and e-mail.

## Folders

| Path | Role |
| --- | --- |
| `src/app` | One folder per page |
| `src/components` | Interface; `admin/config.ts` describes the admin forms |
| `src/lib` | Data access, schedule logic, starting content |
| `supabase/migrations` | Database schema, security rules, starting content |
| `tests` | Unit tests, database security tests (`db/`), browser tests (`e2e.mjs`) |
| `scripts` | Photo optimisation, seed generation, post-build fix |
| `public/.htaccess` | HTTPS, redirects from the old WordPress addresses, security headers |

## Database

| Table | Content | Visitor | Member | Editor | Admin |
| --- | --- | --- | --- | --- | --- |
| `centres`, `departments`, `programs`, `events`, `sermons`, `posts`, `gallery_items`, `site_settings` | Site content | reads published | reads published | full access | full access |
| `contact_messages`, `prayer_requests`, `join_requests`, `donations` | What people send | sends | sends, reads own | same as member | full access |
| `newsletter_subscribers` | E-mail addresses | subscribes | subscribes | subscribes | full access |
| `profiles` | Accounts and roles | none | own, without the role | own | reads all, sets roles through `set_user_role()` |
| Storage `media` | Uploaded files | reads by link | reads by link | manages | manages |

- Every rule is enforced by PostgreSQL, not by the interface. `tests/db/rls.sql` attacks them as each kind of user on every push.
- Prayer requests and messages are readable by admins only, not by editors.
- A trigger limits each public form to 30 entries a minute, all visitors together.
- `programs.end_time` earlier than `start_time` means the session ends the next day.
- Donations are pledges confirmed by the office. No payment is taken online.

## Changing the database

Add a file `supabase/migrations/<YYYYMMDDHHMMSS>_name.sql`; never edit one that has been applied. The pipeline applies it before the new site goes online.
