# Deeds

An iPhone app where your goal is a path through pixel-art worlds. ToDos move your hero forward, slips push them back.

- `game/`: the game itself (HTML canvas and JavaScript). After changing it, run `npm run game`.
- `src/App.tsx`: the native shell. Saves progress on the phone, plays haptics and opens the game.
- `src/lock-screen/`: the lock screen card and Dynamic Island (`deeds-activity.tsx`), the widget (`deeds-widget.tsx`) and the code that updates them (`index.ts`).
- `src/use-voice.ts`: turns speech into text.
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

## Known limits

- iOS ends a lock screen card after 8 hours. Opening the app starts a fresh one. The widget stays until you remove it.
- The AI guide isn't connected. It needs a small server to keep the API key off the phone.
- Progress is saved on the phone only.
