# Nourish

An installable iOS-style Progressive Web App (PWA) for tracking daily calories, macronutrients, hydration reminders, and Apple Health metrics, powered by AI meal scanning, personalized AI nutrition planning, and optional Firebase cloud sync.

## Features

- **Calorie & Macro Dashboard**: Apple Health–inspired daily summary with calorie budget rings, macro progress bars (protein, carbs, fat), and active energy adjustments.
- **Personalized AI Calorie & Macro Calculator**: Welcome onboarding collects age, sex, height, weight, activity level, and goal (*Lose Weight*, *Maintain Weight*, *Gain Muscle*, *Gain Weight*, or *Body Recomposition*) to generate a tailored daily nutrition and hydration plan.
- **Flexible Food Logging**: Search the built-in USDA-aligned food catalog, enter macros manually, or scan meals from a photo or description using the AI meal scanner.
- **Smart Water Reminders**: One-tap hydration logging (`ml` / `oz`), customizable daily goals, reminder intervals, quiet hours, snooze controls, and browser notifications.
- **Apple Health Integration**: Client-side parser for iPhone Apple Health `export.xml` and CSV exports, plus a 7-day biometric dashboard (active calories, steps, body weight, resting heart rate, sleep) with inline editing.
- **Firebase Cloud Sync & Offline Support**: Works offline via local storage, or sign in with Google to sync meals, hydration, goals, and Apple Health logs in real time via Cloud Firestore.
- **iOS Home Screen PWA & Themes**: Installable on iPhone via Safari (*Share → Add to Home Screen*) with an in-app install guide and Light / OLED Dark theme switcher in Settings.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite, `vite-plugin-pwa`, Lucide Icons
- **Backend / Serverless**: Express (`server.ts`) and Vercel Serverless Functions (`api/`)
- **AI**: `@google/genai` (server-side only)
- **Auth & Database**: Firebase Authentication (Google Sign-In) & Cloud Firestore

## Getting Started

### Prerequisites

- Node.js 20+
- A Gemini API key (`GEMINI_API_KEY`)

### Local Development

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

The app runs at `http://localhost:3000`.

### Build for Production

```bash
npm run build
```

## Deployment

### Vercel

1. Import this repository into Vercel (leave **Root Directory** blank).
2. Add `GEMINI_API_KEY` under **Project Settings → Environment Variables**.
3. Deploy — Vercel serves the Vite frontend from `dist/` and automatically runs `api/calculate-plan.ts`, `api/analyze-meal.ts`, and `api/health.ts` as serverless functions.
4. Add your Vercel domain under **Firebase Console → Authentication → Settings → Authorized domains** for Google Sign-In.

### Render / Node.js Hosting

1. Create a **Web Service** connected to this repository.
2. **Build Command**: `npm install --include=dev && npm run build`
3. **Start Command**: `NODE_ENV=production npx tsx server.ts`
4. Add `GEMINI_API_KEY` under **Environment Variables**, and authorize your live domain in Firebase Authentication.

## License

This project is licensed under the [MIT License](./LICENSE).
