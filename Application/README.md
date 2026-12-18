<div align="center">
  <a href="https://gymgo.milanwebportal.com">
    <img src="https://milanwebportal.com/images/Projects/gymgo.webp" alt="GymGo Mobile App" width="600" />
  </a>
  <h1>GymGo - Mobile Fitness &amp; Overload Tracker</h1>
  <p>High-performance Android fitness application powered by Expo 54, React Native 0.81, and the Smart Algorithmic Overload Engine.</p>

  <h2>
    <a href="https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo">DOWNLOAD ON GOOGLE PLAY (v1.0.6)</a>
    &nbsp;|&nbsp;
    <a href="https://gymgo.milanwebportal.com">OFFICIAL GYMGO WEBSITE</a>
  </h2>

  <p><b>Status:</b> Live on Google Play (v1.0.6) | <b>Package ID:</b> <code>com.milanwebportal.gymgo</code> | <b>Platform:</b> Android 8.0+ (Expo 54 / RN 0.81) | <b>Backend:</b> Supabase</p>

  <p><b>Release &amp; Core Tech Stack:</b></p>
  <p>
    <a href="https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo">
      <img src="https://img.shields.io/badge/Google_Play-Live_v1.0.6-FF5722?style=for-the-badge&logo=googleplay&logoColor=white" alt="Live v1.0.6 on Google Play" />
    </a>
    <img src="https://img.shields.io/badge/Expo-54.x-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo 54" />
    <img src="https://img.shields.io/badge/React_Native-0.81-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native 0.81" />
    <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="NativeWind Tailwind" />
  </p>
</div>

---

## Key Features (v1.0.6 Production Architecture)

- **Smart Algorithmic Overload Engine**: Deterministic double-progression weight and rep targets, hybrid 1RM tracking, personal record detection, auto-save workout draft recovery, custom routine templates, and automated smart rest timers with background notifications.
- **566+ Food Macro Database &amp; Adaptive TDEE**: Log meals quickly across 566+ curated foods with dynamic calorie and macro targets tailored to cut, maintenance, or bulk goals.
- **Muscle Recovery &amp; Volume Analytics**: Visual progression charts, muscle group volume breakdown, readiness scoring, and body measurement history.
- **Native HD Exercise Demos (`expo-video`)**: Hardware-accelerated video playback for exercise form demonstrations and structured routines.
- **Offline-First Sync Queue**: Full workout logging, macro tracking, and routine execution without an active internet connection, with resilient local persistence and automatic Supabase cloud reconciliation once connectivity returns.
- **Supabase Auth, Cloud Sync &amp; Instant Account Deletion**: Real-time PostgreSQL synchronization protected by Row Level Security (RLS), plus one-step permanent account and data deletion (`Profile > Account & Data > Delete Account`).
- **RevenueCat + Google Play Billing, Promo Codes &amp; AdMob**: Full Google Play subscription management via RevenueCat, in-app promotional code redemption, and non-intrusive Google AdMob support for free-tier users.
- **Google Health Connect Integration**: Direct Android synchronization for daily steps, active calories burned, and distance.
- **Fluid 120Hz Native UI**: Styled with NativeWind (Tailwind CSS) and Lucide React Native vector icons.

---

## Installation &amp; Local Development

### Prerequisites

- Node.js (v20.x or v22.x LTS)
- npm
- Android Studio / physical Android device

### Steps

1. Navigate to the `Application` directory:
   ```bash
   cd Application
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables in `.env` (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, RevenueCat and AdMob keys).
4. Start the Metro bundler:
   ```bash
   npx expo start
   ```
5. Launch on an Android emulator or physical development build (`npx expo run:android` or EAS Build).
6. Run TypeScript checks and unit tests (Smart Overload Engine and offline sync):
   ```bash
   npm run typecheck
   npm test
   ```

---

## Production Android Release

- **Release Status**: **Live on Google Play (v1.0.6)**
- **Application ID**: `com.milanwebportal.gymgo`
- **Google Play Store**: [https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo](https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo)
- **Local Release Output**: `android/app/build/outputs/apk/release/app-release.apk` (or AAB bundle via Gradle / EAS Build)

---

## Preview

<table align="center" width="100%">
  <tr>
    <td align="center" width="100%">
      <img src="https://milanwebportal.com/images/Projects/gymgo.webp" alt="GymGo Dashboard UI" />
      <br />
      <b>Distraction-Free Workout, Overload &amp; Macro Dashboard</b>
    </td>
  </tr>
</table>

---

## Author &amp; Contact

- **Author**: Milan Petkovski (Milan Web Portal)
- **Google Play Store**: [https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo](https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo)
- **Official GymGo Website**: [https://gymgo.milanwebportal.com](https://gymgo.milanwebportal.com)
- **Agency Website**: [https://milanwebportal.com](https://milanwebportal.com)
- **Support &amp; Data Deletion**: [https://gymgo.milanwebportal.com/support.html](https://gymgo.milanwebportal.com/support.html)
- **Contact Email**: `contact@milanwebportal.com`
- **Support Development**: [https://paypal.me/milanwebportal](https://paypal.me/milanwebportal)

---

<p align="center">Designed and Engineered by <b>Milan Web Portal</b></p>
