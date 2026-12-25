# Going live

`cmcibertoua.com` currently serves WordPress from the same Hostinger account. **Upload to a test subdomain first.** Uploading straight into the WordPress folder replaces its `.htaccess` and breaks it.

## 1. Supabase

1. Open the project `pjqpcqlzaufidgbycbor` > **Project Settings > API Keys** and copy the **publishable** key.
2. **Authentication > URL Configuration**: Site URL `https://cmcibertoua.com`; add the redirect URLs `https://cmcibertoua.com/**`, `https://nouveau.cmcibertoua.com/**` and `http://localhost:3000/**`.
3. **Project Settings > Database**: note the database password (reset it if it is lost).
4. **Account > Access Tokens** (supabase.com/dashboard/account/tokens): create a token named `github-actions`.

5. If you prefer to prepare the database by hand, paste each file of `supabase/migrations` into the **SQL Editor** and run them in order, once each. Then see "Migrations run by hand" below.

Supabase's built-in e-mail service only sends a few messages an hour. Before opening accounts to everyone, set up your own under **Authentication > Emails > SMTP** (a Hostinger mailbox works: `smtp.hostinger.com`, port 465).

## 2. Hostinger

1. hPanel > **Domains > Subdomains**: create `nouveau.cmcibertoua.com` and note its folder.
2. hPanel > **Files > FTP Accounts**: create an account **limited to that folder**. Note the host, user and password.
3. **SSL**: check that a certificate covers the subdomain.

## 3. GitHub

Repository > **Settings > Secrets and variables > Actions**. Type the values yourself; never send them in a chat or commit them.

| Secrets | Value |
| --- | --- |
| `SUPABASE_ACCESS_TOKEN` | Token from step 1.4 |
| `SUPABASE_DB_PASSWORD` | Database password |
| `FTP_SERVER` | FTP host |
| `FTP_USERNAME` | FTP user |
| `FTP_PASSWORD` | FTP password |

| Variables | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://pjqpcqlzaufidgbycbor.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `NEXT_PUBLIC_SITE_URL` | `https://nouveau.cmcibertoua.com` |
| `SUPABASE_PROJECT_REF` | `pjqpcqlzaufidgbycbor` (turns the migrations on) |
| `FTP_SERVER_DIR` | `./` when the FTP account is limited to the folder |
| `DEPLOY_ENABLED` | `true` (turns the upload on) |

Then **Actions > Pipeline > Run workflow**.

**Migrations run by hand.** The first time only, put the numbers of the files you already ran in the "Migrations already run by hand" box, otherwise the pipeline tries to create the same tables again and stops:

```
20261225000001 20261225000002 20261226000001 20261226000002
```

## 4. First administrator

Create your account on the site, confirm the e-mail, then run once in Supabase > **SQL Editor**:

```sql
update public.profiles set role = 'admin' where email = 'YOUR-EMAIL';
```

Other roles are then given from `/admin/`. What the administration can do: [ADMINISTRATION.md](ADMINISTRATION.md).

## 5. Switching the main domain

1. Check the test address: forms, login, admin, the six languages, phone display.
2. hPanel > **Files > Backups**: create a full backup of files **and** database, and download it.
3. Move the WordPress files out of `public_html` into a folder outside it. Do not delete them.
4. Create an FTP account limited to `public_html`, update the FTP secrets, and set `NEXT_PUBLIC_SITE_URL` to `https://cmcibertoua.com`.
5. Run the pipeline, then clear the cache in hPanel (**Performance > CDN / Cache**).

To go back: put the WordPress files back in `public_html`, including its `.htaccess`.
