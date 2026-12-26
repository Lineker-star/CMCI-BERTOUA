# Going live

```
VS Code ──push──► GitHub main ──tests, build──► GitHub hostinger ──► public_html
```

The pipeline builds the site and pushes the finished files to the `hostinger` branch. Hostinger watches that branch. Never edit it by hand, and never connect Hostinger to `main`: that branch holds the source code, not the site.

## 1. Supabase

1. Open the project `pjqpcqlzaufidgbycbor` > **Project Settings > API Keys** and copy the **publishable** key.
2. **Authentication > URL Configuration**: Site URL `https://cmcibertoua.com`; add the redirect URLs `https://cmcibertoua.com/**` and `http://localhost:3000/**`.
3. **Project Settings > Database**: note the database password (reset it if it is lost).
4. **Account > Access Tokens** (supabase.com/dashboard/account/tokens): create a token named `github-actions`.

5. If you prefer to prepare the database by hand, paste each file of `supabase/migrations` into the **SQL Editor** and run them in order, once each. Then see "Migrations run by hand" below.

Supabase's built-in e-mail service only sends a few messages an hour. Before opening accounts to everyone, set up your own under **Authentication > Emails > SMTP** (a Hostinger mailbox works: `smtp.hostinger.com`, port 465).

## 2. Hostinger

1. hPanel > **Websites > Add website > I have a site > Deploy from Git**, with the domain `cmcibertoua.com`. If the website already exists: its dashboard > **Advanced > Git**.
2. **Connect with GitHub**, authorise, and select the repository `CMCI-BERTOUA`.
3. Branch `hostinger`, source directory `./`, root directory `public_html`, then **Deploy**. Each deployment deletes the files of the root directory that are not in the branch: back up anything worth keeping first.
4. Check that **Auto-deployment** is on.
5. **Security > SSL**: check that the certificate is active. The site always redirects to HTTPS.

## 3. Automatic database updates (optional)

Repository > **Settings > Secrets and variables > Actions**. Type the values yourself; never send them in a chat or commit them.

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `SUPABASE_ACCESS_TOKEN` | Token from step 1.4 |
| Secret | `SUPABASE_DB_PASSWORD` | Database password |
| Variable | `SUPABASE_PROJECT_REF` | `pjqpcqlzaufidgbycbor` (turns the updates on) |

Then **Actions > Pipeline > Run workflow**.

**Migrations run by hand.** The first time only, put the numbers of the files you already ran in the "Migrations already run by hand" box, otherwise the pipeline tries to create the same tables again and stops:

```
20261225000001 20261225000002 20261226000001 20261226000002 20261227000001 20261227000002 20261227000003
```

## 4. First administrator

Create your account on the site, confirm the e-mail, then run once in Supabase > **SQL Editor**:

```sql
update public.profiles set role = 'admin' where email = 'YOUR-EMAIL';
```

Other roles are then given from `/admin/`. What the administration can do: [ADMINISTRATION.md](ADMINISTRATION.md).

**Codes no longer arrive?** (mailbox closed, password changed) Run this in the SQL Editor, log in, then connect the mailbox again and confirm a code:

```sql
update public.mail_settings set login_code = false;
```

## 5. Going back

Hostinger > **Advanced > Git > All deployments** shows what is online. To return to an earlier version, revert the change on `main` and push: the pipeline publishes the result.
