# Deeds

An iPhone app where each goal is a path through a pixel-art world, with gates along the way. Every hero starts in World 1, and each goal they reach takes them to the next world. ToDos move your hero forward, slips push them back.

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

## The AI guide

The guide's server is the `guide` function in the Supabase project named Deeds (`googjbsqsfidnmyvwgbh`). `eas.json` tells the app where it is; both values there are safe to ship. The Claude key stays on the server and never goes in the app. Without the server, the game still works, and Talk only saves notes and offers basic ToDos.

It needs these set in the Supabase dashboard:

- [Anonymous sign-ins](https://supabase.com/dashboard/project/googjbsqsfidnmyvwgbh/auth/providers) on, so each phone gets an id without an email.
- [Edge Function secrets](https://supabase.com/dashboard/project/googjbsqsfidnmyvwgbh/functions/secrets):
  - `ANTHROPIC_API_KEY`: a key from the [Claude Console](https://platform.claude.com). Set a monthly spend limit there.
  - `GUIDE_MODEL`: the ID of the Claude model to use.
  - `GUIDE_DAILY_LIMIT` (optional, 40) and `GUIDE_TOTAL_LIMIT` (optional, 300): messages per day for one phone, and for everyone together.

Changing a secret doesn't need a new build. If answers fail, look at the function's logs; they never include what people wrote.

After changing code in `supabase/`:

```bash
npx supabase@latest login
npx supabase@latest link --project-ref googjbsqsfidnmyvwgbh
npx supabase@latest db push
npx supabase@latest functions deploy guide --use-api
```

Before the App Store: the app asks permission before sending anything to Claude. The App Store privacy answers and privacy policy need to mention it too.

## Known limits

- iOS ends a lock screen card after 8 hours. Opening the app starts a fresh one. The widget stays until you remove it.
- The daily limits slow down misuse but don't prove a message came from the app. Keep the spend limit in the Claude Console on.
- Progress is saved on the phone only.
