# Canteen Manager

Native app for one canteen owner to track items, daily sales, cost, and profit. Money is stored in paise. Each sale keeps the selling price and cost from the moment it was saved.

```
canteen app/
  mobile/     Expo app (Android and iOS)
  server/     Express + Prisma + SQLite API
```

## Install

```bash
cd server && npm install
cd ../mobile && npm install
```

## Start the API

```bash
cd server
cp .env.example .env
npx prisma migrate dev
npx prisma db seed
npm run dev
```

The API listens on `0.0.0.0:4000`. Health check: `http://127.0.0.1:4000/api/health`.

"Today" on the server uses `Asia/Kolkata` (`CANTEEN_TIMEZONE`).

## Point the phone at your laptop

`localhost` on a phone is the phone itself. Use your computer's Wi-Fi address.

```bash
ipconfig getifaddr en0
```

In `mobile/.env`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.20:4000
```

Replace the address with yours. Restart Expo after changing it. Phone and laptop must be on the same Wi-Fi. If macOS asks, allow incoming connections for Node.

## Run on a phone with Expo Go

Install Expo Go from the Play Store or App Store.

```bash
cd mobile
cp .env.example .env
npm start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS).

## Build an Android APK

Set `EXPO_PUBLIC_API_URL` in `mobile/eas.json` to your deployed server before building. An APK cannot use `localhost`.

```bash
cd mobile
npx eas-cli login
npx eas-cli build -p android --profile preview
```

`preview` and `production` produce an installable APK.

## Checks

```bash
cd server && npm run typecheck && npm run lint
cd ../mobile && npm run typecheck
```

With the API running:

```bash
cd server && npx tsx scripts/verify.ts
```
# canteen-app
