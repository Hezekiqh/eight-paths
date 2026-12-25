# Deeds

An iPhone app where your goal is a path through pixel-art worlds. ToDos move your hero forward, slips push them back.

- `game/`: the game itself (HTML canvas and JavaScript). After changing it, run `npm run game`.
- `src/App.tsx`: the native shell. Saves progress on the phone, plays haptics and opens the game.
- `src/lock-screen/`: the lock screen card and Dynamic Island (`deeds-activity.tsx`), the widget (`deeds-widget.tsx`) and the code that updates them (`index.ts`).
- `src/use-voice.ts`: turns speech into text.
- `src/guide.ts`: sends questions to the AI guide's server and brings back its answers.
- `supabase/`: that server. `functions/guide` holds the prompts and calls Claude, `migrations/` counts messages for the daily limits.
- `ios/` is generated, so don't edit it. Native settings live in `app.json`.

## Put it on your iPhone

The app needs its own build. Expo Go can't show lock screen cards or widgets.

```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest device:create                          # once per iPhone
npx eas-cli@latest build --platform ios --profile preview # sign in to Apple when asked
```

Open the link it gives you on the iPhone to install. iPhones need Developer Mode on for this kind of build.

For TestFlight: `npx eas-cli@latest build --platform ios --profile production --auto-submit`

## Turn on the AI guide

The game works without this; Talk then only saves notes and offers basic ToDos. The Claude key stays on the server and never goes in the app.

1. Create a new project for Deeds at [supabase.com](https://supabase.com/dashboard). Under Authentication, turn on anonymous sign-ins, so each phone gets an id without an email.
2. Create an API key in the [Claude Console](https://platform.claude.com) and set a monthly spend limit there.
3. In this folder, make a file named `supabase/.env.local`. Git ignores it.

   ```
   ANTHROPIC_API_KEY=your key
   GUIDE_MODEL=the ID of the Claude model to use
   GUIDE_DAILY_LIMIT=40
   GUIDE_TOTAL_LIMIT=300
   ```

   The limits are messages per day: for one phone, and for everyone together.
4. Set up the server:

   ```bash
   npx supabase@latest login
   npx supabase@latest link --project-ref your-project-ref
   npx supabase@latest db push
   npx supabase@latest secrets set --env-file supabase/.env.local
   npx supabase@latest functions deploy guide --use-api
   ```

5. Tell the app where the server is. Both values are on the Supabase project's API settings page and are safe to ship. Use the publishable key, never the secret one.

   ```bash
   npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_URL --value https://your-project-ref.supabase.co --environment preview --environment production --visibility plaintext
   npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value your-publishable-key --environment preview --environment production --visibility plaintext
   ```

6. Build the app again.

To change the model or limits later, edit the file and repeat `secrets set`. No new build is needed. If answers fail, look at the `guide` function's logs in Supabase; they never include what people wrote.

Before the App Store: the app asks permission before sending anything to Claude. The App Store privacy answers and privacy policy need to mention it too.

## Known limits

- iOS ends a lock screen card after 8 hours. Opening the app starts a fresh one. The widget stays until you remove it.
- The daily limits slow down misuse but don't prove a message came from the app. Keep the spend limit in the Claude Console on.
- Progress is saved on the phone only.
