# Architecture

## Overview

```
Visitor ──► Hostinger (static HTML, images, .htaccess)
   │
   └──────► Supabase (PostgreSQL + row-level security, Auth, Storage)
                 ▲
GitHub Actions ──┴─ tests ► migrations ► build ► hostinger branch ► Hostinger
```

- **Next.js static export.** Every page is ready-made HTML: fast on mobile networks, readable by search engines, and it runs on any Hostinger plan without Node.js.
- **Content appears twice.** Pages are built with the database content of the moment, then the browser asks Supabase for the current rows. An edit in the admin is visible at once; the nightly rebuild refreshes the HTML that search engines read.
- **Six languages.** Each page exists at `/fr/`, `/en/`, `/es/`, `/ar/` (right to left), `/zh/` and `/ko/`. `/` opens the visitor's language. French is the reference: a missing translation shows the French text.
- **Pages are data.** A page is a list of sections (`sections.type` + `sections.content`). `src/lib/blocks.ts` lists the section types and their fields; the site draws them and the admin builds its forms from the same list. A page or article created in the admin works at once through `/{lang}/page/?slug=` and `/{lang}/blog/article/?slug=`, and gets its own HTML at the next build.
- **Fallback.** Without a reachable database, pages show the content in `src/lib/content.ts` and `src/lib/pages.ts`. Forms then say that sending failed and offer WhatsApp and e-mail.

## Folders

| Path | Role |
| --- | --- |
| `src/app/[lang]` | Public routes; `[slug]` builds every CMS page |
| `src/app/admin` | Administration, a single page |
| `src/components` | Interface; `sections.tsx` draws the page sections, `admin/` holds the CMS |
| `src/lib` | Data access, schedule logic, starting content |
| `src/i18n/{lang}` | Translations: `site` and `admin` (interface), `content` (starting content) |
| `supabase/migrations` | Database schema, security rules, starting content |
| `tests` | Unit tests, database security tests (`db/`), browser tests (`e2e.mjs`) |
| `scripts` | Photo optimisation, translation check, seed generation, post-build step (language chooser, 404) |
| `public/.htaccess` | HTTPS, redirects from the old WordPress addresses, security headers |

## Database

| Table | Content | Visitor | Member | Editor | Admin |
| --- | --- | --- | --- | --- | --- |
| `centres`, `departments`, `programs`, `events`, `sermons`, `posts`, `gallery_items`, `site_settings` | Site content | reads published | reads published | full access | full access |
| `pages`, `sections`, `nav_items`, `ui_texts` | Pages, their sections, menus, reworded interface texts | reads published | reads published | full access | full access |
| `content_history` | Every change, with the previous version | none | none | reads, restores | reads, restores |
| `adverts`, `advert_stats` | Pop-ups, cards and bars; views and clicks | reads running ones | reads running ones | full access | full access |
| `message_replies` | E-mails sent to visitors | none | none | none | reads; written by `api/mail.php` |
| `mail_settings`, `login_codes`, `trusted_sessions` | Second login step | none | none | none | none, functions only |
| `contact_messages`, `prayer_requests`, `join_requests`, `donations` | What people send | sends | sends, reads own | same as member | full access |
| `newsletter_subscribers` | E-mail addresses | subscribes | subscribes | subscribes | full access |
| `profiles` | Accounts and roles | none | own, without the role | own | reads all, sets roles through `set_user_role()` |
| Storage `media` | Uploaded files | reads by link | reads by link | manages | manages |

- Every rule is enforced by PostgreSQL, not by the interface. `tests/db/rls.sql` attacks them as each kind of user on every push.
- Prayer requests and messages are readable by admins only, not by editors.
- Translations: `pages`, `sections`, `nav_items` and `ui_texts` hold `{"fr": …, "en": …}` objects; the older tables keep French in their columns and the rest in `translations`.
- Built-in pages can be edited or hidden, not deleted.
- A trigger limits each public form to 30 entries a minute, all visitors together.
- `programs.end_time` earlier than `start_time` means the session ends the next day.
- Donations are pledges confirmed by the office. No payment is taken online.

## Changing the database

Add a file `supabase/migrations/<YYYYMMDDHHMMSS>_name.sql`; never edit one that has been applied. The pipeline applies it before the new site goes online.

## E-mail and the second login step

`public/api/mail.php` runs on Hostinger and sends every e-mail through the mailbox set in the admin. The mailbox password and a random key are stored in `.cmci-mail`, with a copy in each folder **above** `public_html`; the database only knows the key's fingerprint.

1. The password opens a Supabase session, but `is_staff()` and `is_admin()` stay false, so every access rule refuses.
2. The browser asks `mail.php` for a code. The database creates it only for a caller that holds the key, and stores its hash. The browser never sees it.
3. `confirm_login_code()` marks that session as trusted for 7 days: five attempts per code, ten minutes, eight codes an hour.

The step is off until an administrator confirms a first code, so a wrong mailbox cannot lock anyone out.
`public/api/share.php` gives link previews to articles published since the last build.

## Texts and languages

Write interface texts in French inside `t("…")`, then:

```bash
npm run i18n            # fails if a language is missing something
npm run i18n -- todo    # writes the missing texts to i18n-todo/{lang}.json
```

A new section type needs an entry in `src/lib/blocks.ts` and its drawing in `src/components/sections.tsx`.
