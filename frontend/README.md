# InkTrack – frontend (3 laboratorinis darbas)

React 19 + Vite sąsaja Laravel REST API (`/api/v1`). Kalba: lietuvių.

## Paleidimas

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://127.0.0.1:8000/api/v1
npm run dev                 # http://localhost:5173
npm run build               # produkcinė versija į dist/
```

Backend'as turi veikti (`php artisan migrate:fresh --seed && php artisan serve`). Testiniai naudotojai (slaptažodis `password123`): `test@example.com` (user), `moderator@example.com`, `admin@example.com`.

## Ką padaro sąsaja

| Sritis | Realizacija |
|---|---|
| CRUD per UI | Žanrai ir knygos (admin, skiltis „Valdymas“), atsiliepimai (knygos puslapyje), naudotojų rolės ir šalinimas (admin), savo profilio redagavimas |
| Registracija, prisijungimas, žetonų atnaujinimas | `src/auth.jsx`, `src/api.js`: gavus 401 klientas vieną kartą iškviečia `POST /auth/refresh`, išsaugo naują porą ir pakartoja užklausą; nepavykus – atsijungia |
| Atsijungimas | `POST /auth/logout` su refresh žetonu, tada žetonai pašalinami iš `localStorage` |
| Hierarchiniai URL | Knygos puslapis naudoja `/genres/{g}/books/{b}` ir `/genres/{g}/books/{b}/reviews` |
| Puslapiavimas, paieška, filtravimas | Komponentas `Pagination`, `?search=`, `?genre_id=` |
| Viršelių įkėlimas | Admin knygos formoje failo laukas su peržiūra (`POST /books/{id}/cover`, multipart, iki 2 MB). Paveikslėlis rodomas visas (`object-fit: contain`) |
| Naujausi atsiliepimai | Pradžios puslapyje 3 naujausi (`GET /reviews?sort=latest&per_page=3`) |
| Moderavimo skiltis | Meniu „Atsiliepimai“ moderatoriui ir administratoriui: visi atsiliepimai, šalinimas per modalą |

## Reikalavimų atitikimas

| Reikalavimas | Kur |
|---|---|
| Wireframe'ai | [`docs/wireframes/`](../docs/wireframes) (SVG + PNG, desktop ir mobile) |
| Responsive, breakpoint'ai | `src/styles.css`: `@media (max-width: 768px)` (pagrindinis), 480px; antraštės hamburger meniu įjungiamas ≤1100px |
| Paveikslėlių prisitaikymas | `img { max-width: 100%; height: auto }`, viršeliai `aspect-ratio: 3/4` + `object-fit: cover` |
| Skirtingas Header / Content / Footer stilius | Header: tamsiai ruda + šviesios „pilulės“; turinys: kreminis popierius, kortelės; footer: beveik juodas, žalsvi akcentai. Analogiški elementai (nuorodos, mygtukai) skirtingi: header – kontūrinis/auksinis mygtukas, turinyje – bordo mygtukas su šešėliu, footer – pabrauktos nuorodos |
| Įvedimo elementai | `text`, `email`, `password`, `search`, `url`, `textarea`, `select`, `range` (įvertinimas 1–5 kas 0.5) |
| Transitions / animacijos | Kortelių „pakilimas“, puslapio atsiradimas, modalo pasirodymas, pranešimai (toast), spinner'is; `prefers-reduced-motion` gerbiamas |
| Responsive meniu | Desktop: horizontalus; ≤768px: hamburger (`aria-expanded`) |
| Vektorinės ikonos | `lucide-react` (SVG) |
| Kitoks šriftas | Google Fonts: Fraunces (antraštės) ir Inter (tekstas) |
| Modalinis langas | Atsiliepimo forma, trynimo patvirtinimas, žanrų/knygų formos (Esc, fokuso gaudyklė, `role="dialog"`) |
| Spalvos | Paletė `:root` kintamaisiais: krem. `#f6efe3`, ruda `#4a2c1a`, bordo `#8c2f39`, auksinė `#b8893b`, žalia `#2f5d50` |
| Tinklelis | 8 px vienetas, `.container` 1120 px, `.grid-3/.grid-4` |
| Pasiekiamumas | „Skip link“, `label` kiekvienam laukui, `aria-*`, matomi `:focus-visible`, kontrastingos spalvos |
| Debesis, Git | Žr. [`docs/DEPLOY_AZURE.md`](../docs/DEPLOY_AZURE.md) |

## Struktūra

```
src/
  api.js            # fetch klientas, žetonai, automatinis refresh
  auth.jsx          # AuthContext (login, register, logout, rolė iš JWT)
  components/       # Layout (header/footer), ui (Modal, Pagination, Stars, Cover...), cards
  pages/            # Home, Genres, Books, BookDetail, Auth, Profile, Admin
  styles.css
```

## Žetonų saugojimas

Žetonai laikomi `localStorage` ir siunčiami `Authorization: Bearer` antraštėje. Privalumas: nėra CSRF rizikos, paprasta SPA + atskiras API domenas. Trūkumas: XSS atveju skriptas gali pavogti žetonus (React pagal nutylėjimą escape'ina išvestį, o `dangerouslySetInnerHTML` nenaudojamas). Alternatyva – `HttpOnly; Secure; SameSite` slapukas: apsaugo nuo XSS skaitymo, bet reikia CSRF apsaugos ir CORS su `credentials`.
