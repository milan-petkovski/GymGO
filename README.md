<div align="center">
  <a href="https://gymgo.milanwebportal.com">
    <img src="https://milanwebportal.com/images/Projects/showcase/sgymgo.png" alt="GymGo Hero Banner" width="700" />
  </a>
  <h1>GymGo - Precision Fitness &amp; Overload Ecosystem</h1>
  <p><b>A high-performance fitness platform built around the Smart Algorithmic Overload Engine, 566+ food macro nutrition tracking, and real-time cloud analytics.</b></p>

  <h2>
    <a href="https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo">DOWNLOAD ON GOOGLE PLAY</a>
    &nbsp;|&nbsp;
    <a href="https://gymgo.milanwebportal.com">EXPLORE GYMGO WEBSITE</a>
  </h2>

  <p>
    <a href="https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo">
      <img src="https://img.shields.io/badge/Google_Play-Live_v1.0.6-FF5722?style=flat-square&logo=googleplay&logoColor=white" alt="Live v1.0.6 on Google Play" />
    </a>
    <a href="https://gymgo.milanwebportal.com">
      <img src="https://img.shields.io/badge/Website-gymgo.milanwebportal.com-00c853?style=flat-square" alt="Website" />
    </a>
    <a href="https://github.com/milan-petkovski/GymGO/blob/main/LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License" />
    </a>
    <a href="https://reactnative.dev/">
      <img src="https://img.shields.io/badge/React_Native-0.81-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native" />
    </a>
    <a href="https://expo.dev/">
      <img src="https://img.shields.io/badge/Expo-54.x-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo" />
    </a>
    <a href="https://supabase.com/">
      <img src="https://img.shields.io/badge/Supabase-Cloud_Sync-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
    </a>
    <a href="https://vite.dev/">
      <img src="https://img.shields.io/badge/Vite-8.0-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    </a>
  </p>

  <p>
    <b>Performance Tier:</b> Smart Overload Engine | Offline-First Sync | Expo 54 + RN 0.81 | Real-Time Cloud Sync | 120Hz Native Animations
  </p>
</div>

---

## Quick Navigation

- [About GymGo](#about-gymgo)
- [Platform Availability](#platform-availability)
- [Key Features](#key-features)
- [System Architecture &amp; Tech Stack](#system-architecture--tech-stack)
- [Repository Structure](#repository-structure)
- [Installation &amp; Setup](#installation--setup)
  - [Mobile Application (Application/)](#mobile-application-application)
  - [Official Website (Website/)](#official-website-website)
- [Author &amp; Support](#author--support)

---

## About GymGo

**GymGo** (`com.milanwebportal.gymgo`, **v1.0.6** live on [Google Play](https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo)) is an athlete-focused fitness tracking platform built to remove friction from workout logging, macro management, and systematic progressive overload. Powered by **Expo 54**, **React Native 0.81 (New Architecture)**, and **Supabase**, it pairs an offline-first Android mobile application with a multi-page web portal compiled via **Vite 8**.

---

## Platform Availability

| Platform                | Deployment State | Target Architecture                                                                                                              |
| :---------------------- | :--------------: | :------------------------------------------------------------------------------------------------------------------------------- |
| **Android Application** | **[Live on Google Play (v1.0.6)](https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo)** | Expo 54 + React Native 0.81 (`com.milanwebportal.gymgo`) with Offline-First sync, Google Health Connect, RevenueCat + Google Play Billing, Promo Codes, and AdMob support |
| **Official Web Portal** |     **Live**     | Static Vite 8 bundle deployed on Netlify Edge ([gymgo.milanwebportal.com](https://gymgo.milanwebportal.com))                     |
| **iOS Application**     |     Planned      | Expo 54 universal architecture with Apple HealthKit compatibility                                                                |

---

## Key Features

- **Smart Algorithmic Overload Engine**: Deterministic double-progression weight and rep targets, hybrid 1RM strength estimation, PR detection, automated smart rest timers with lock-screen notifications, auto-save workout crash recovery, and reusable custom workout routines.
- **566+ Food Macro Database &amp; Adaptive TDEE**: Fast meal logging across 566+ verified foods with adaptive TDEE calorie budgeting and protein, carb, and fat tracking.
- **Muscle Recovery &amp; Performance Analytics**: Weekly volume distribution, muscle fatigue readiness indicators, body measurement tracking, and historical progression charts.
- **Native HD Exercise Playback**: Smooth hardware-accelerated demonstration playback powered by `expo-video`.
- **Offline-First Resilience &amp; Sync Queue**: Full workout logging, macro tracking, and routine execution without an active internet connection, with resilient local persistence and automatic cloud reconciliation once connectivity returns.
- **Google Health Connect Integration**: Direct Android synchronization for daily steps, active calories burned, and distance.
- **Real-Time Cloud Synchronization**: Profile, workout, routine, and nutrition synchronization backed by Supabase PostgreSQL, Auth, and Row Level Security (RLS), including instant in-app account deletion.
- **Flexible Monetization &amp; Entitlements**: Integrated RevenueCat + Google Play Billing subscriptions, promotional code redemption, and Google AdMob support for free-tier users.
- **Serverless Web Support &amp; Compliance**: Direct Supabase REST `support_tickets` intake on both the Support page and the floating Quick Support widget, with full Google Play Data Deletion compliance.

---

## System Architecture &amp; Tech Stack

```mermaid
flowchart TD
    User["Athlete / User"] -->|"Mobile Experience"| MobileApp["Expo 54 & React Native 0.81 App"]
    User -->|"Web Portal & Support"| WebApp["Vite 8 Multi-Page Website"]

    subgraph MobileClient["Mobile Client Architecture (com.milanwebportal.gymgo)"]
        MobileApp --> Navigation["React Navigation v7 Stack & Tabs"]
        MobileApp --> OverloadEngine["Smart Algorithmic Overload Engine"]
        MobileApp --> VideoLayer["expo-video HD Exercise Player"]
        MobileApp --> StateLayer["Zustand 5 Global Store"]
        MobileApp --> UI["NativeWind Tailwind & Native Animated UI"]
    end

    subgraph CloudAndMonetization["Backend & Monetization Services"]
        MobileApp <-->|"Auth, RLS & Cloud Sync"| Supabase[("Supabase PostgreSQL")]
        MobileApp <-->|"Subscriptions & Promo Codes"| RevenueCat["RevenueCat + Google Play Billing"]
        MobileApp <-->|"Free Tier Ads"| AdMob["Google AdMob"]
        WebApp -->|"REST Support Tickets"| Supabase
    end

    subgraph ProductionHosting["Web Hosting & Scheduled Jobs"]
        WebApp --> NetlifyEdge["Netlify CDN + Strict CSP Headers"]
        NetlifyFunc["Netlify Scheduled keep-alive"] --> Supabase
    end
```

### Core Technologies

- **Mobile Framework**: Expo 54, React Native 0.81 (New Architecture), React 19
- **Package Identifier**: `com.milanwebportal.gymgo`
- **Progression &amp; Analytics**: Smart Algorithmic Overload Engine (double-progression, hybrid 1RM, adaptive TDEE, muscle recovery analytics)
- **Media &amp; UI**: `expo-video`, NativeWind (Tailwind CSS), Lucide Icons
- **State Management**: Zustand 5
- **Health &amp; Telemetry**: Google Health Connect (`react-native-health-connect`)
- **Monetization**: RevenueCat (`react-native-purchases`) + Google Play Billing, Promo Codes, Google Mobile Ads (AdMob)
- **Backend &amp; Database**: Supabase (PostgreSQL, Auth, Realtime, Row Level Security, REST `support_tickets`)
- **Web Portal**: Vite 8, Tailwind CSS 3.4, PostCSS, GSAP 3.12, Netlify Functions

---

## Repository Structure

```text
GymGO/
|-- Application/            # Expo 54 / React Native 0.81 mobile application
|   |-- components/         # Reusable UI widgets, modals, and cards
|   |-- navigation/         # Tab and Stack navigation configurations
|   |-- screens/            # Workout, Nutrition, Analytics, Trainers, Profile screens
|   |-- services/           # Supabase, Overload Engine, Health Connect, Billing services
|   |-- store/              # Zustand global state slices
|   |-- App.js              # Mobile application entry point
|   `-- README.md           # Mobile application documentation
|-- Website/                # Vite 8 multi-page web portal and support center
|   |-- netlify/functions/  # Scheduled Supabase keep-alive function
|   |-- public/             # Static images, external analytics.js, robots.txt, sitemap.xml
|   |-- index.html          # Main landing page
|   |-- support.html        # Serverless support form & account deletion center
|   |-- reset-password.html # Password recovery & Supabase auth redirect page
|   |-- privacy.html        # Privacy Policy & Google Play Data Deletion section
|   |-- terms.html          # Terms of Service
|   |-- input.css           # Unified Tailwind + custom stylesheet
|   |-- script.js           # GSAP animations, Quick Support widget & GA4 events
|   `-- vite.config.js      # Vite 8 multi-page build configuration
|-- supabase/               # RevenueCat webhook Edge Function & production RLS scripts
|-- netlify.toml            # Root Netlify build config, secrets safelist & strict CSP headers
|-- CONTRIBUTING.md         # Engineering standards and contribution guide
|-- LICENSE                 # MIT License
`-- README.md               # Root project documentation
```

---

## Installation &amp; Setup

### Prerequisites

- Node.js 20.x or 22.x LTS
- npm
- Android Studio / physical Android test device (or EAS Build development client)

### Mobile Application (`Application/`)

1. Navigate to the mobile application directory:
   ```bash
   cd Application
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure `.env` with your public Supabase, RevenueCat, and AdMob keys, then start Expo:
   ```bash
   npx expo start
   ```
4. Run TypeScript checks and unit tests (Smart Overload Engine & offline sync):
   ```bash
   npm run typecheck
   npm test
   ```

### Official Website (`Website/`)

1. Navigate to the website directory:
   ```bash
   cd Website
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the local preview server:
   ```bash
   npm run dev
   ```
4. Compile the production bundle into `Website/dist`:
   ```bash
   npm run build
   ```

---

## The Story &amp; Support

Hi! I am Milan Petkovski, a 20-year-old software engineering student and web developer from Belgrade, Serbia. GymGo was built to give lifters and athletes a fast, disciplined platform for tracking progressive overload and daily macros.

If GymGo helps you stay consistent with your training goals and you want to support ongoing development and server infrastructure:

- [Support via PayPal](https://paypal.me/milanwebportal)

---

## Author &amp; Support

Developed and maintained by **Milan Petkovski** (**Milan Web Portal**).

- **Official GymGo Portal**: [https://gymgo.milanwebportal.com](https://gymgo.milanwebportal.com)
- **Google Play Store**: [https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo](https://play.google.com/store/apps/details?id=com.milanwebportal.gymgo)
- **Agency Website**: [https://milanwebportal.com](https://milanwebportal.com)
- **Support Center**: [https://gymgo.milanwebportal.com/support.html](https://gymgo.milanwebportal.com/support.html)
- **Contact Email**: `contact@milanwebportal.com`

---

## License

This project is licensed under the [MIT License](https://github.com/milan-petkovski/GymGO/blob/main/LICENSE).

---

<p align="center">Designed and Engineered by <b>Milan Web Portal</b></p>
