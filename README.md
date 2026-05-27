# CoifLib — Plateforme d'entraide coiffure gratuite

> Inspiré de BlaBlaCar, Airbnb, Uber — pour la coiffure de proximité

---

## Stack technique

| Couche | Technologie |
|---|---|
| Frontend | Next.js 15 + TypeScript |
| UI | TailwindCSS + shadcn/ui |
| Backend | Supabase (PostgreSQL + Auth + Storage + Realtime) |
| Maps | Mapbox GL JS |
| Animations | Framer Motion |
| Déploiement | Vercel |

---

## Structure du projet

```
coiflib/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (main)/
│   │   ├── map/page.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── bookings/page.tsx
│   │   ├── chat/[id]/page.tsx
│   │   └── profile/page.tsx
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/              # shadcn/ui components
│   ├── map/
│   │   ├── MapView.tsx
│   │   ├── HairdresserPin.tsx
│   │   └── FilterChips.tsx
│   ├── booking/
│   │   ├── HairdresserSheet.tsx
│   │   ├── BookingCard.tsx
│   │   └── AvailabilityPicker.tsx
│   ├── chat/
│   │   ├── ChatWindow.tsx
│   │   └── MessageBubble.tsx
│   ├── dashboard/
│   │   ├── OnlineToggle.tsx
│   │   ├── AvailabilityCalendar.tsx
│   │   └── BookingRequests.tsx
│   └── layout/
│       ├── BottomNav.tsx
│       ├── Sidebar.tsx
│       └── Header.tsx
├── hooks/
│   ├── useAuth.ts
│   ├── useGeolocation.ts
│   ├── useHairdressers.ts
│   ├── useBookings.ts
│   ├── useChat.ts
│   └── useRealtime.ts
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── mapbox.ts
│   └── utils.ts
├── types/
│   └── index.ts
├── styles/
│   └── globals.css
└── supabase/
    ├── schema.sql
    ├── seed.sql
    └── policies.sql
```

---

## Installation

### 1. Cloner et installer

```bash
git clone <repo>
cd coiflib
npm install
```

### 2. Variables d'environnement

Créer `.env.local` :

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
NEXT_PUBLIC_MAPBOX_TOKEN=pk.eyJ...
```

### 3. Base de données Supabase

Dans le SQL Editor de Supabase, exécuter dans l'ordre :
1. `supabase/schema.sql`
2. `supabase/policies.sql`
3. `supabase/seed.sql`

### 4. Lancer en développement

```bash
npm run dev
```

### 5. Déployer sur Vercel

```bash
npx vercel --prod
```

---

## Comptes de test

| Email | Mot de passe | Rôle |
|---|---|---|
| amina@test.com | Test1234! | Coiffeuse (nattes, tresses, brushing) |
| sarah@test.com | Test1234! | Coiffeuse (dégradé, coupe courte) |
| client@test.com | Test1234! | Client |
