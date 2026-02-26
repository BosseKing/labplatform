# 🔬 LRIA Lab — Plateforme de Gestion

Interface React + TypeScript + Tailwind CSS + shadcn/ui pour la gestion du laboratoire de recherche.

---

## 🗂 Structure du projet

```
src/
├── types/               # Types TypeScript partagés (User, Project, etc.)
├── constants/           # Config statique (rôles, navigation, données mock)
│   ├── roles.ts
│   ├── navigation.ts
│   └── mockData.ts      ← remplacer par de vraies données API
├── contexts/            # React Contexts (Auth, Theme)
│   ├── AuthContext.tsx
│   └── ThemeContext.tsx
├── hooks/               # Custom hooks (useAuth, useTheme re-exportés)
├── lib/
│   └── utils.ts         # cn(), getInitials(), buildThemeColors()
├── services/            # Couche API — communication avec Flask
│   ├── api.ts           ← Axios instance (JWT interceptors, proxy Vite)
│   ├── auth.service.ts
│   ├── users.service.ts
│   ├── projects.service.ts
│   └── publications.service.ts
├── components/
│   ├── icons/Icons.tsx  # Icônes SVG inline
│   ├── layout/          # Shell, Sidebar, Header, UserBlock
│   ├── auth/            # LoginPage
│   └── dashboard/       # Dashboard, StatCard, PanelCard, …
└── pages/
    └── GenericPage.tsx  # Page générique (skeleton + empty state)
```

---

## 🚀 Installation

```bash
# 1 — Cloner / extraire le projet
cd lab-platform

# 2 — Installer les dépendances
npm install

# 3 — Configurer l'environnement
cp .env.example .env
# Modifier VITE_USE_MOCK=true pour le dev sans backend

# 4 — Lancer en développement
npm run dev
# → http://localhost:3000
```

---

## 🔌 Connexion au backend Flask

### Mode Mock (développement)
Par défaut `VITE_USE_MOCK=true` — toutes les données viennent de `src/constants/mockData.ts`.

### Mode API réel
1. Passer `VITE_USE_MOCK=false` dans `.env`
2. Le proxy Vite redirige `/api/*` → `http://localhost:5000` (configurable dans `vite.config.ts`)
3. Implémenter les routes Flask attendues (voir commentaires dans chaque service)

### Routes Flask attendues

| Service              | Méthode | Route                     | Réponse                          |
|----------------------|---------|---------------------------|----------------------------------|
| auth.service.ts      | POST    | /api/auth/login           | `{ user, access_token, refresh_token }` |
| auth.service.ts      | POST    | /api/auth/logout          | `200 OK`                         |
| auth.service.ts      | GET     | /api/auth/me              | `User`                           |
| users.service.ts     | GET     | /api/users                | `PaginatedResponse<User>`        |
| projects.service.ts  | GET     | /api/projects             | `PaginatedResponse<Project>`     |
| publications.service | GET     | /api/publications         | `PaginatedResponse<Publication>` |

### Format de réponse paginée Flask (exemple)

```python
# Flask — exemple de réponse paginée
return jsonify({
    "data": [...],
    "total": 124,
    "page": 1,
    "per_page": 20,
    "pages": 7
})
```

### Authentification JWT

L'intercepteur Axios (`src/services/api.ts`) :
- Ajoute automatiquement `Authorization: Bearer <token>` à chaque requête
- Tente un refresh automatique si le token expire (401)
- Redirige vers `/` si le refresh échoue

### CORS Flask (développement)

```python
from flask_cors import CORS
CORS(app, origins=["http://localhost:3000"])
```

---

## 🎨 Ajouter une nouvelle page

1. Créer `src/pages/MaPage.tsx`
2. Ajouter l'entrée dans `src/constants/navigation.ts` → `NAV` et `PAGE_META`
3. Importer et router dans `src/components/layout/Shell.tsx`
4. Créer le service correspondant dans `src/services/mapage.service.ts`

---

## 🧑‍💻 Rôles disponibles

| Rôle       | Email de démo         | Dashboard            |
|------------|-----------------------|----------------------|
| admin      | admin@labo.dz         | Gestion complète     |
| student    | etudiant@labo.dz      | Projets & cours      |
| teacher    | prof@labo.dz          | Cours & étudiants    |
| secretary  | sec@labo.dz           | Planning & docs      |
| researcher | chercheur@labo.dz     | Projets & pubs       |
| labhead    | chef@labo.dz          | Direction & budget   |

---

## 📦 Stack

- **React 18** + **TypeScript 5**
- **Vite 5** (HMR, proxy API)
- **Tailwind CSS 3** + **tailwindcss-animate**
- **shadcn/ui** (Radix UI primitives)
- **Axios** (HTTP client avec intercepteurs JWT)
- **lucide-react** (icônes supplémentaires)
