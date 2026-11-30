# Contributing to GymGo

Thank you for your interest in contributing to the **GymGo** (`com.milanwebportal.gymgo`) fitness ecosystem. This guide covers workspace architecture, engineering standards, security policies, and local setup instructions for developers maintaining or extending the platform.

---

## 1. Project Architecture &amp; Workspaces

The GymGo repository contains two primary workspaces plus shared serverless functions:

```text
GymGO/
|-- Application/              # Expo 54 & React Native 0.81 mobile application
|   |-- components/           # Reusable UI widgets, video players, and cards
|   |-- navigation/           # React Navigation v7 tab and stack configurations
|   |-- screens/              # Workout, Nutrition, Analytics, Trainers, and Profile screens
|   |-- services/             # Supabase sync, Smart Overload Engine, RevenueCat, AdMob
|   |-- store/                # Zustand 5 global state slices
|   `-- App.js                # Mobile application entry point
|
|-- Website/                  # Vite 8 multi-page web portal & support center
|   |-- dist/                 # Production static bundle (4 HTML entry points)
|   |-- netlify/functions/    # Scheduled Supabase keep-alive function
|   |-- public/               # Images, external analytics.js, robots.txt, sitemap.xml
|   |-- index.html            # Main landing page
|   |-- support.html          # Serverless support tickets & account deletion page
|   |-- privacy.html          # Privacy Policy & Google Play Data Deletion compliance
|   |-- terms.html            # Terms of Service
|   |-- input.css             # Tailwind CSS + unified portal styles
|   |-- script.js             # GSAP ScrollTrigger animations & support ticket handlers
|   `-- vite.config.js        # Vite 8 build configuration
|
|-- supabase/                 # RevenueCat webhook Edge Function & production RLS scripts
|-- netlify.toml              # Root Netlify build config, secrets safelist & strict CSP headers
|-- LICENSE                   # MIT License
`-- README.md                 # Public documentation and system overview
```

---

## 2. Local Setup &amp; Development

### 2.1 Prerequisites

- **Node.js**: v20.x or v22.x LTS
- **npm**
- **Android Studio** or physical Android device for testing `com.milanwebportal.gymgo`

### 2.2 Mobile Application (`Application/`)

```bash
cd Application
npm install
npx expo start
```

Note: Native modules such as `expo-video`, Google Health Connect, RevenueCat (`react-native-purchases`), and Google AdMob require an EAS development build or native Android build (`npx expo run:android`) for full end-to-end testing beyond Expo Go.

### 2.3 Web Portal (`Website/`)

```bash
cd Website
npm install
npm run dev      # Start Vite 8 local development server
npm run build    # Compile production bundle to Website/dist
```

---

## 3. Engineering &amp; Design Standards

### 3.1 Hero Section 100vh Requirement

The landing page hero section must always fill the full viewport height across desktop and mobile browsers:

```css
min-height: 100vh;
min-height: 100dvh;
```

### 3.2 Character Encoding, Punctuation &amp; Diacritics

- **Clean UTF-8 without BOM**: Every source and documentation file must be saved as clean UTF-8 without a Byte Order Mark.
- **Regional Diacritics**: Preserve regional characters (`č`, `ć`, `š`, `đ`, `ž`) cleanly without mojibake corruption.
- **No Long Dashes**: Do not use en-dashes or em-dashes in copy, code comments, or documentation; use standard ASCII hyphens or clean sentence punctuation instead.

### 3.3 Visual Identity &amp; Iconography

- Use **Lucide React Native** for mobile icons and Lucide / custom inline SVG icons for the web portal.
- Never use emojis in UI code, copy, comments, or Markdown documentation.

### 3.4 Accessibility (a11y) &amp; Form UX

- Maintain a minimum touch target size of `44x44px` (`48px` preferred on web) on interactive buttons and controls.
- Keep all form `<input>`, `<select>`, and `<textarea>` elements at `16px` (`1rem`) minimum font size so mobile browsers do not trigger unwanted viewport zoom.
- Validate fields after user interaction (`blur` / `submit`), clear errors on `input`, and render non-color text feedback with `aria-invalid` and `role="status"` announcements.

### 3.5 Cloud Security, Strict CSP &amp; Google Play Compliance

- Never expose `SUPABASE_SERVICE_ROLE_KEY` in client bundles. Only publishable/anon keys are permitted in client-side configurations, backed by strict PostgreSQL Row Level Security (RLS).
- Do not add inline `<script>` blocks or `javascript:` URLs in `Website/*.html`; keep scripts externalized so `Website/netlify.toml` enforces its strict `Content-Security-Policy` without `'unsafe-inline'` in `script-src`.
- Preserve both instant in-app account deletion (`Profile > Account Settings > Delete Account`) and web deletion instructions (`privacy.html#data-deletion` and `support.html`) for Google Play User Data compliance.

---

## 4. Git Workflow &amp; Submissions

- Keep commits atomic, concise, and written as short sentences in English.
- Always run `npm run build` in `Website/` to verify zero Vite/PostCSS errors across all four HTML entry points before submitting web changes.
- Test responsive layouts across mobile, tablet, and desktop viewports.

---

## 5. Support the Project

If you want to support ongoing GymGo maintenance and infrastructure:

- [Support via PayPal](https://paypal.me/milanwebportal)

---

_Thank you for helping maintain and advance the GymGo platform._

---

<p align="center">Designed and Engineered by <b>Milan Web Portal</b></p>
