# Sage

A calm, personal AI chat app for phone and desktop. You sign in with a username and PIN,
chats are saved in your own Supabase project, and replies stream in live from DeepSeek
(or any OpenAI-compatible AI). The AI key stays on the server, never in the browser.

- Live replies, word by word, with a **Stop** button
- Markdown: headings, lists, tables, code blocks with **Copy**
- Copy, Retry, thumbs up / down on replies; edit a message you sent
- Chats get a short automatic title; rename, delete, and search them
- Settings: your name, how the AI should respond, Fast or Thinking model
- Arabic and English, with text direction picked automatically
- Feels like a phone app (no zoom, slide-in menu); side menu always visible on desktop

It's plain HTML, CSS and JavaScript (no build step), plus two Supabase Edge Functions.

```
web/                    the app (this is what gets published)
  config.js             your Supabase URL + public key (empty = demo mode)
supabase/
  migrations/           database tables and security rules
  functions/chat/       talks to the AI with your secret key
  functions/signup/     creates accounts (username + PIN)
.github/workflows/      publish to GitHub Pages, deploy to Supabase
```

## Try it now (demo mode)

With `web/config.js` left empty, the app runs in **demo mode**: no sign in, chats
saved in your browser, sample replies. Serve the `web` folder with any static server:

```bash
cd web
python3 -m http.server 8080
# open http://localhost:8080
```

## Set it up for real

You need: a GitHub account, a Supabase account (free plan is fine), and a DeepSeek API key
from <https://platform.deepseek.com>.

### 1. Make a Supabase project

On <https://supabase.com>, create a new project. Write down:

- the **database password** you choose,
- the **project ref** (the id in `https://<ref>.supabase.co`),
- the **Project URL** and the **anon / publishable key** (Project Settings > API).

Also create an **access token**: Account (top right) > Access Tokens.

### 2. Put the code on GitHub

Create a new repository and push this folder to its `main` branch.

### 3. Add secrets and variables to the GitHub repo

In the repo: **Settings > Secrets and variables > Actions**.

| Kind | Name | Value |
|---|---|---|
| Secret | `SUPABASE_ACCESS_TOKEN` | the access token from step 1 |
| Secret | `SUPABASE_DB_PASSWORD` | the database password |
| Secret | `DEEPSEEK_API_KEY` | your DeepSeek key |
| Secret | `SIGNUP_CODE` | *optional:* an invite code so others can make accounts |
| Variable | `SUPABASE_PROJECT_REF` | the project ref |
| Variable | `SUPABASE_URL` | `https://<ref>.supabase.co` |
| Variable | `SUPABASE_ANON_KEY` | the anon / publishable key (it is meant to be public) |
| Variable | `APP_NAME` | *optional:* a different name than Sage |
| Variable | `ALLOWED_ORIGINS` | *optional:* your site address, e.g. `https://you.github.io` |

Then turn on Pages: **Settings > Pages > Source: GitHub Actions**.

### 4. Run the workflows

Go to the **Actions** tab and run **Deploy Supabase**, then **Publish web app**
(they also run by themselves when you push changes to `supabase/` or `web/`).

- *Deploy Supabase* creates the tables, saves your secrets in Supabase and deploys
  the `chat` and `signup` functions.
- *Publish web app* writes `config.js` from your variables and publishes the site.
  The address is shown in the run and under Settings > Pages.

### 5. Create your account

Open the site, tap **Create an account**, pick a username and a 4 to 8 digit PIN.
The **first account needs no invite code** (that's you). After that, new accounts need the
`SIGNUP_CODE` invite code; if you don't set one, sign up is closed.

**Recommended:** in Supabase go to **Authentication > Sign In / Providers** and turn off
**Allow new users to sign up**. The app's own sign-up still works (it creates accounts on
the server), and this blocks the public sign-up route entirely. Even without it, accounts
made that way can't use the app or the AI: only accounts created by the `signup` function
get a profile.

## Setting it up by hand (without GitHub Actions)

1. **Database:** in Supabase, open **SQL Editor**, paste the contents of
   `supabase/migrations/20261212000000_init.sql` and run it.
2. **Functions:** with the [Supabase CLI](https://supabase.com/docs/guides/cli):
   ```bash
   supabase link --project-ref <ref>
   supabase secrets set DEEPSEEK_API_KEY=sk-... SIGNUP_CODE=your-code
   supabase functions deploy chat --no-verify-jwt
   supabase functions deploy signup --no-verify-jwt
   ```
   (You can also add secrets in the dashboard: **Edge Functions > Secrets**.)
3. **App:** fill in `web/config.js` with your Project URL and anon / publishable key, then
   host the `web` folder anywhere static: GitHub Pages, Netlify, Cloudflare Pages, Vercel…

## AI settings

These are Supabase secrets (Edge Functions > Secrets), or GitHub variables if you use the workflow.

| Name | Default | What it does |
|---|---|---|
| `DEEPSEEK_API_KEY` | none (required) | The AI key. `AI_API_KEY` works too. |
| `AI_BASE_URL` | `https://api.deepseek.com` | Any OpenAI-compatible API. |
| `AI_MODEL` | `deepseek-flash` | Model for **Fast**. |
| `AI_THINKING_MODEL` | same as `AI_MODEL` | Model for **Thinking**. |
| `AI_THINKING_PARAM` | `on` | Sends DeepSeek's `thinking` on/off switch. Set `off` for other providers. |
| `APP_NAME` | `Sage` | The name the AI uses for itself. |
| `MAX_INPUT_CHARS` | `200000` | Longest history sent. Older messages are dropped first. |
| `SIGNUP_CODE` | none | Invite code for accounts after the first. |
| `ALLOWED_ORIGINS` | any | Comma-separated sites allowed to call the functions. |

DeepSeek changes model names from time to time. If replies fail with a model error, check
the model list in your DeepSeek dashboard and set `AI_MODEL` (and `AI_THINKING_MODEL`).
If DeepSeek ever rejects the thinking switch, the function retries once without it.

## Good to know

- **Security:** every table has row level security, so each person only sees their own
  chats. The AI key is only in Supabase secrets. The Supabase URL and anon / publishable
  key in `config.js` are designed to be public.
- **PINs:** a PIN is easier to guess than a long password. Supabase limits sign-in attempts,
  but use 6 to 8 digits if others know your username.
- **Long replies:** Supabase limits how long one function call may run, so a very long
  "Thinking" reply can be cut off. The part that arrived is kept, marked "Stopped".
- **Libraries** (in `web/vendor`, no CDN needed): marked, DOMPurify, highlight.js,
  supabase-js. Their licenses are in `web/vendor/LICENSES.txt`.
