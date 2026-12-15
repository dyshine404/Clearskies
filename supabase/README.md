# Family accounts setup (Supabase, free)

Roots Rising works without this: learners can use profiles saved on one device. Family accounts add real
usernames and passwords, progress that follows a learner to any device, and a parent view you can open from your own phone.

## How it works

- A **parent or teacher** creates a family account with an email address and password.
- In the family account, the parent creates each **learner's** account: a nickname, a username and a password.
  Learners never give an email address.
- Learners sign in on the site with their username and password. Their progress is saved to the family account.
- The parent signs in at **Parents & teachers** to see each learner's time, lessons, quiz results, pop quizzes,
  primary sources examined and written responses, and to change a learner's level or password.

Passwords are stored only as bcrypt hashes. Five wrong passwords in a row pause a learner account for 10 minutes.
Changing a learner's password signs them out everywhere. Each parent can see only their own learners.

## One-time setup

1. **Create the project.** At [supabase.com](https://supabase.com), sign up and click **New project**.
   Save the database password somewhere safe (it is not needed by the app).
2. **Create the tables.** Open **SQL Editor → New query**, paste all of [`setup.sql`](setup.sql), and click **Run**.
   It should finish with "Success. No rows returned". Running it again is safe.
3. **Point email links at the site.** Open **Authentication → URL Configuration**:
   - **Site URL:** `https://dyshine404.github.io/Clearskies/`
   - **Redirect URLs:** add `https://dyshine404.github.io/Clearskies/`
4. **Connect the website.** In **Project Settings → API**, copy the **Project URL** and the **anon / publishable** key.
   In GitHub, open the repository's **Settings → Secrets and variables → Actions → Variables** and add:
   - `SUPABASE_URL` = the Project URL
   - `SUPABASE_ANON_KEY` = the anon / publishable key

   Then re-run the **Deploy website** workflow (Actions tab → Deploy website → Run workflow).

Never put the `service_role` / secret key anywhere in the site or the repository.

## Good to know

- **Email confirmation.** By default Supabase asks new parents to confirm their email. Its built-in email service
  sends only a few emails per hour, which is fine for a family. For a whole class, add your own SMTP server under
  **Authentication → Emails**.
- **Free plan pausing.** Supabase pauses free projects after about a week with no activity. If the site says it can't
  reach the server, sign in to Supabase and click **Restore project**. Regular use keeps it awake.
- **Children's privacy.** Learner accounts hold only a nickname, age, avatar, username and learning progress, and are
  created by a parent or teacher. Use first names or nicknames.
