# ChopperHub deployment package

This package contains three independent folders: `01-vercel-site`, `02-supabase`, and `03-discord-bot`. The browser only receives public leaderboard rows and the authenticated user’s count. The private webhook token, Discord bot token, Supabase service-role key, and OAuth client secret remain server-side.

## Local preview versus live deployment

You can now open `01-vercel-site/index.html` directly in a browser. It uses relative asset paths and displays clearly labeled demo leaderboard rows; Discord login and live Supabase data intentionally activate only after deployment because a direct `file://` page has no Vercel serverless API or environment variables. For live behavior, import `01-vercel-site` into Vercel, configure the variables below, and open the deployed URL.

For a local HTTP preview instead of direct file opening, run `python3 -m http.server 8080` from inside `01-vercel-site` and visit `http://localhost:8080`. This previews the real static asset paths, but live OAuth and database calls still require the Vercel deployment and its server-side variables.

## Architecture

Discord OAuth signs a user in at `chopperhub.vercel.app`. The Vercel callback verifies that the account belongs to guild `1504970411526455496`, then upserts the user in Supabase. If the account is not a guild member, the user is redirected to `https://discord.gg/yourserver?login=required`. The VPS bot polls for newly authenticated users, creates a private text channel, denies `@everyone` visibility, allows the Discord member and bot to access it, creates a Discord webhook named `<Discord name>'s Servant`, sends `Hello World, webhook url`, and records the provisioning result.

Hits are counted by the Vercel endpoint `/hook/<64-character-token>`. The token is generated in Supabase and is never returned by `/api/me`; the public dashboard therefore cannot reveal it. Every request to a valid token increments the counter through a server-side PostgreSQL function. This design uses ordinary Vercel serverless requests and Supabase REST/Postgres, which are suitable for a free-tier starting deployment, but traffic and provider limits must still be monitored.

## 1. Discord application setup

Use application/client ID `1538213373471232140`. In the Discord Developer Portal, add this exact OAuth2 redirect URL:

`https://chopperhub.vercel.app/api/auth/callback`

Enable the `identify` and `guilds` OAuth scopes. Invite the bot to server `1504970411526455496` with the permissions in the table below. Enable the **Server Members Intent** under Bot settings because the bot must resolve the logged-in member before creating a private channel. Never commit the bot token or client secret.

| Permission | Why it is needed |
|---|---|
| View Channels | Read the target server and newly created channels |
| Manage Channels | Create private text channels |
| Manage Webhooks | Create the user-named Discord webhook |
| Send Messages | Send the initial message and operate in the private channel |
| Read Message History | Allow the bot to work with the channel history |

For least privilege, do not grant Administrator. The bot’s role must be above any role whose permissions it needs to manage; channel overwrites still explicitly restrict access to the target member and bot.

## 2. Supabase setup

Create a Supabase project, open SQL Editor, and execute `02-supabase/schema.sql`. Copy the project URL and service-role key only into Vercel server-side variables and the VPS environment. Never use the service-role key in `app.js` or any other browser file.

## 3. Vercel setup

Import `01-vercel-site` as a GitHub repository or upload it through Vercel. Set these Production environment variables:

```text
PUBLIC_BASE_URL=https://chopperhub.vercel.app
DISCORD_CLIENT_ID=1538213373471232140
DISCORD_CLIENT_SECRET=replace-with-discord-client-secret
DISCORD_GUILD_ID=1504970411526455496
DISCORD_INVITE_URL=https://discord.gg/yourserver
SESSION_SECRET=replace-with-a-long-random-secret
SUPABASE_URL=https://replace.supabase.co
SUPABASE_SERVICE_ROLE_KEY=replace-with-supabase-service-role-key
```

Generate a session secret locally with `openssl rand -hex 32`. Redeploy after adding variables. Do not add `.env` files to GitHub.

## 4. VPS bot setup

Copy `03-discord-bot` to the VPS, install Python 3.11 or newer, create a virtual environment, and run `pip install -r requirements.txt`. Set the following environment variables before starting `bot.py`:

```text
DISCORD_BOT_TOKEN=replace-with-bot-token
DISCORD_GUILD_ID=1504970411526455496
SUPABASE_URL=https://replace.supabase.co
SUPABASE_SERVICE_ROLE_KEY=replace-with-supabase-service-role-key
DISCORD_CHANNEL_CATEGORY_ID=optional-category-id
POLL_SECONDS=15
```

Run it under a process supervisor such as systemd so it restarts after a reboot. The bot must be online continuously to provision channels. The included bot does not expose an HTTP port and does not need an inbound firewall rule.

## Important operational notes

The site does not show the webhook token or Discord webhook URL to users. The hit endpoint is intentionally public to the holder of the secret URL; anyone who obtains that URL can generate hits. If you need stronger abuse protection later, add HMAC signatures, per-token rate limits, or a separate authenticated sender. The current counter is atomic, so concurrent requests do not overwrite each other.

The exact custom domain `chopperhub.vercel.app` must be available in your Vercel account and configured as the production domain. If the domain is unavailable, update `PUBLIC_BASE_URL` and the Discord redirect URL to the assigned Vercel domain.

## Files

| Folder | Contents |
|---|---|
| `01-vercel-site` | Static HTML/CSS/JS, Vercel serverless API functions, `vercel.json`, and logo |
| `02-supabase` | SQL schema, indexes, security settings, and RPC functions |
| `03-discord-bot` | One-file Python bot and `requirements.txt` for VPS hosting |
