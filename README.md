# AHREFS CSV Analyzer — Zero-to-Running Guide (Roman Urdu)

**Stack:** Next.js 16 (App Router), TypeScript, MongoDB Atlas, Vercel, n8n, Hostinger VPS.  
**MVP:** Browser se CSV read karna → Next.js API ko batches bhejna → MongoDB me save karna → ranked keyword list show karna → n8n ko report bhejna.

> ⚠️ **Learning-only starter:** Is package mein login, permissions, rate limits, billing, background import queue, and AI API integration **nahi** hain. Public internet par real users ko access dene se **pehle** authentication + authorization zaroor lagao. Yeh code working starter ki tarah likha gaya hai, production-ready SaaS nahi.

## 1. Pehle samjho: connections kahan hain?

```text
YOUR BROWSER
  | CSV pick + PapaParse (raw file stays in browser)
  | fetch('/api/projects')
  | fetch('/api/projects/:id/keywords') in batches of 150
  | fetch('/api/projects/:id/analysis')
  v
NEXT.JS ON YOUR LAPTOP (later VERCEL)
  |- Frontend: src/components/Dashboard.tsx
  |- API backend: src/app/api/**/route.ts
  |- MongoDB client: src/lib/mongodb.ts
  |- Validation: src/lib/validators.ts
  |- Scoring: src/lib/ahrefs.ts
  |                 \\
  |                  --> MONGODB ATLAS: projects + keywords
  |
  +-- POST /api/projects/:id/automate --HTTPS--> n8n webhook (Hostinger VPS)
                                                --> Email/Telegram/Google Sheets workflows later
```

**Security:** MongoDB password aur n8n secret browser mein **kabhi** nahi jayenge. `NEXT_PUBLIC_` prefix in secrets par nahi lagana.

## 2. Windows setup — bilkul zero se

1. **Node.js LTS** (Node 20.9+ minimum; recommended 22 LTS or newer compatible), **VS Code**, **Git** install karo.
2. VS Code mein project folder open karo: `File > Open Folder > ahrefs-analyzer-starter`.
3. `Terminal > New Terminal` (PowerShell) khol kar yeh commands run karo:

```powershell
node -v
npm -v
npm install
npm run test:score
Copy-Item .env.example .env.local
```

`.env.local` ko VS Code mein open karo aur **MongoDB URI** enter karo (agla section).

> Agar `npm install` package registry/network issue de, internet check karo, phir same command dobara run karo. ZIP ke andar `node_modules` nahi (download install ke dauran hote hain).

## 3. MongoDB Atlas setup: database aur connection

1. [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) par account banao.
2. Project create karo (misal `AhrefsProject`), **Free cluster** choose karo.
3. **Database Access / Database Users** → database username/password banao. Minimum necessary permissions do (development ke liye chosen database ka `readWrite`).
4. **Network Access / IP Access List** → **Add Current IP Address** (laptop ka public IP). Save/confirm.
5. **Clusters → Connect → Drivers → Node.js** mein `mongodb+srv://...` connection string copy karo.
6. `<password>` ko apne actual DB-user password se replace karo. Special characters ko percent/URL encode karna pad sakta hai (e.g. `@` becomes `%40`).
7. `.env.local` yeh form mein edit karo:

```dotenv
MONGODB_URI=mongodb+srv://DB_USER:ENCODED_DB_PASSWORD@YOUR_CLUSTER.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=ahrefs_analyzer
N8N_WEBHOOK_URL=
N8N_WEBHOOK_SECRET=
```

8. DB name (`ahrefs_analyzer`) aur `projects`, `keywords` collections pehli successful write par MongoDB khud create kar sakta hai.
9. `.env.local` **GitHub par commit nahi** karna; `.gitignore` mein already excluded hai.

**MongoDB server kahan hai?** Atlas already cloud database server hai; beginner ko apna MongoDB VPS par install karne ki zaroorat nahi.

## 4. Local server start + test

```powershell
npm run dev
```

Open browser: **http://localhost:3000**

Dashboard par **Test MongoDB** dabao, `Connected ✅` aana chahiye. API bhi check kar sakte ho:

- `http://localhost:3000/api/health` → `{"ok":true,"database":"connected"}`
- `http://localhost:3000/api/projects` → projects list (initially empty)

**Frontend → Backend** ka simple example:

```ts
const response = await fetch('/api/health');
const data = await response.json();
console.log(data);
```

**Backend → Database** ka simple example (already `src/app/api/health/route.ts` mein):

```ts
const db = await getDb();
await db.command({ ping: 1 });
```

Front-end se **direct MongoDB connect nahi karna**. Database URL hamesha server-side code mein rahe.

## 5. CSV upload aur analysis

1. `sample-data/ahrefs_keywords_sample.csv` select karo (dummy demo data; real Ahrefs export nahi).
2. Project name, category (SaaS/APK/Content Website) select karo.
3. **Analyze keywords** dabao.
4. Frontend `PapaParse` library se file read karega. Server par original CSV upload nahi hoti.
5. `POST /api/projects` naya project banata hai.
6. Har 150 keyword ka batch `POST /api/projects/:id/keywords` se MongoDB save hota hai.
7. `GET /api/projects/:id/analysis` top 50 keyword opportunities return karta hai.
8. MongoDB Atlas → Collections mein `projects` aur `keywords` documents check karo.

**CSV columns:** `Keyword`/`Keywords`, `Volume`/`Search Volume`, `KD`/`Keyword Difficulty`, `CPC`/`Cost Per Click`. `Keyword` column required hai. Ahrefs report types alag hote hain; isliye columns check karna zaroori hai.

**MVP limits:** 8 MB browser file / first 5,000 valid CSV rows / 150 per HTTP batch / top 50 in result. Large files ke liye future mein object storage + VPS worker + async job queue best hai. Yeh version JSON batches use karta hai kyunke Vercel Function request size 4.5MB hai.

**Current illustrative score (0–100):**

```text
50% * normalized monthly search volume
35% * (100 - KD)
15% * normalized CPC
```

Absent metric par **neutral 50** assign hota hai. Yeh **SEO-opportunity heuristic** hai, guaranteed revenue, ranking, ya business profitability nahi. Business selection mein SERP review, search intent, margins, product feasibility aur competition manually check karni hogi. App niche type ko abhi tag ki tarah save karta hai; true AI niche research add karna next milestone hai.

## 6. Folder-by-folder modules

```text
ahrefs-analyzer-starter/
├── .env.example                      # copy to .env.local; secrets yahan
├── .gitignore                        # secrets and node_modules ignored
├── package.json                      # npm dependencies + commands
├── next.config.ts                    # Next config
├── tsconfig.json                     # TypeScript config
├── src/
│   ├── app/
│   │   ├── page.tsx                  # website home route
│   │   ├── layout.tsx                # page HTML wrapper
│   │   ├── globals.css               # UI styling
│   │   └── api/
│   │       ├── health/route.ts       # GET: database connectivity test
│   │       └── projects/
│   │           ├── route.ts          # GET list, POST create project
│   │           └── [id]/
│   │               ├── keywords/route.ts # POST: 150 rows batch upload
│   │               ├── analysis/route.ts # GET: keyword rank results
│   │               └── automate/route.ts # POST: n8n webhook
│   ├── components/
│   │   └── Dashboard.tsx             # client CSV input + fetch() + table
│   └── lib/
│       ├── mongodb.ts               # server-only MongoDB connection
│       ├── collections.ts           # database document shapes
│       ├── types.ts                 # shared TypeScript types
│       ├── validators.ts            # Zod request validation
│       ├── ahrefs.ts                # normalize CSV + calculate score
│       └── responses.ts             # safe API error response
├── scripts/check-score.cjs           # CSV parsing + score checks
├── sample-data/
│   └── ahrefs_keywords_sample.csv   # synthetic demo keywords
└── docker/n8n/
    ├── docker-compose.yml           # VPS n8n + Caddy HTTPS proxy
    ├── Caddyfile                    # TLS reverse proxy
    └── .env.example                 # N8N_DOMAIN and encryption key
```

## 7. API overview (yaad karne ke liye)

| Method | Endpoint | Kya karta hai |
|---|---|---|
| GET | `/api/health` | Check MongoDB connection |
| POST | `/api/projects` | Create project name + niche type |
| GET | `/api/projects` | Show last 20 projects |
| POST | `/api/projects/:id/keywords` | Save maximum 150 keyword rows |
| GET | `/api/projects/:id/analysis` | Top 50 keywords + count |
| POST | `/api/projects/:id/automate` | Send top 10 to n8n |

Example backend JSON:

```json
{
  "name": "AI SaaS Ideas",
  "nicheType": "SaaS"
}
```

Example keyword batch:

```json
{
  "rows": [
    { "keyword": "ai invoice software", "volume": 1900, "kd": 18, "cpc": 3.8 },
    { "keyword": "habit tracker web app", "volume": 1000, "kd": null, "cpc": null }
  ]
}
```

**Note:** Endpoint URLs example ke liye hain; `:id` ko actual MongoDB ID se replace karo.

## 8. n8n + Hostinger VPS setup (optional, Step 2 after local working)

**Aim:** Hostinger VPS par n8n 24/7 run hoga; Next.js API HTTPS webhook call karegi.

1. Hostinger se Ubuntu VPS provision karo. Root password/SSH key secure rakho. DNS mein `n8n.yourdomain.com` ka **A record** VPS ke public IP par point karo.
2. SSH login (Windows PowerShell):

```powershell
ssh root@YOUR_VPS_IP
```

3. VPS par Docker Engine aur Docker Compose plugin **official instructions** se install karo: https://docs.docker.com/engine/install/ubuntu/ . Docker service verify:

```bash
docker --version
docker compose version
```

4. Host firewall/cloud firewall mein port **80/443** allow karo, SSH (22) ko apne IP se restrict karo. n8n port `5678` direct public internet par open **mat** karo.
5. `docker/n8n` folder ke 3 files VPS par copy karo (SCP/SFTP/Git), then VPS terminal:

```bash
cd /path/to/n8n
cp .env.example .env
openssl rand -hex 32
```

6. `nano .env` khol kar domain set karo aur generated random secret `N8N_ENCRYPTION_KEY` mein paste karo.
7. Start:

```bash
docker compose up -d
docker compose ps
docker compose logs --tail=100 n8n
```

8. DNS ready hone ke baad `https://n8n.yourdomain.com` open karo. Caddy Let's Encrypt se HTTPS manage karega. n8n par initial owner account create karo. Apni n8n encryption key aur volume backups safe rakho.

**Important:** Included Docker example n8n ke built-in SQLite volume par hai, beginner/test use ke liye. Production workflows ke liye Postgres, backups, pinned image versions, monitoring aur security hardening karo. VPS ko app frontend/backend host karne ke liye nahi, sirf automation ke liye use kar rahe hain.

## 9. n8n webhook create + Next.js se connect

n8n mein new workflow banao:

```text
Webhook (POST, path: ahrefs-report, Header Auth)
   ↓
Edit Fields / Code (optional: extract projectName and topKeywords)
   ↓
Email / Telegram / Google Sheets node (configure your own credentials)
```

- Webhook node: method `POST`, path `ahrefs-report`.
- **Authentication → Header Auth** credential set karo: header **`x-ahrefs-secret`**, value ek long random secret.
- Test ke liye `Listen for Test Event` + **Test URL**. Real use ke liye workflow **Publish/Activate** karke **Production URL** copy karo.
- Local frontend project `.env.local` mein (same secret as n8n credential):

```dotenv
N8N_WEBHOOK_URL=https://n8n.yourdomain.com/webhook/ahrefs-report
N8N_WEBHOOK_SECRET=YOUR_LONG_RANDOM_SECRET
```

- Next server restart karo (`Ctrl+C`, `npm run dev`). Pehle keyword CSV analyze karo, phir **Send top 10 to n8n** button dabao.
- `src/app/api/projects/[id]/automate/route.ts` server side se HTTPS POST karta hai, aur secret sirf HTTP header mein bhejta hai (browser ko nahi).
- Test webhook usually `/webhook-test/...`; Production URL usually `/webhook/...`. Exact URL **n8n node se copy** karna.

## 10. Vercel deployment

1. GitHub repo banao, project files push karo. **`.env.local` kabhi commit nahi** karna.
2. [Vercel](https://vercel.com) dashboard → Add New → Project → GitHub repository import.
3. Framework `Next.js` auto-detected hona chahiye. Build command default `next build`.
4. Project **Settings → Environment Variables** mein yeh 4 variables add karo:

```text
MONGODB_URI
MONGODB_DB
N8N_WEBHOOK_URL
N8N_WEBHOOK_SECRET
```

5. Vercel deploy karo. Live link open karke `/api/health` aur demo CSV test karo.
6. **Atlas network access:** Local development mein apna laptop IP allowlist karo. Production mein Vercel default dynamic outbound IPs use kar sakta hai: secure option **Vercel Static IPs / Secure Compute** (plan availability check) aur Atlas IP allowlist mein wahi fixed IPs. `0.0.0.0/0` public-all address allowlist ko permanent recommendation **mat** samjho; MongoDB ke docs is par warning dete hain.
7. Secrets kabhi `NEXT_PUBLIC_` variables mein nahi, sirf server env mein rakho. Secrets change hon to redeploy.

**Vercel aur Hostinger ek doosre ke competitor nahi is setup mein:** Vercel app frontend + API host karta hai, Hostinger VPS independent n8n backend service. Database MongoDB Atlas par.

## 11. Common errors + quick fixes

| Error | Kya check karo |
|---|---|
| `npm` command not found | Node.js install aur terminal restart |
| `Cannot find module` | `npm install` complete hua? |
| `/api/health` shows 503 | Mongo URI, DB password encoding, Atlas IP allowlist, cluster ready? |
| Mongo auth error | DB *user* password use kiya? Atlas website login alag hota hai |
| CSV shows no valid keywords | `Keyword` ya `Keywords` column present hai? CSV comma-delimited hai? |
| Request `413` | File directly function par mat bhejo; batches/Blob/worker use karo |
| n8n 503 | `.env.local` webhook vars missing hain; app restart karo |
| n8n 401/403 | Webhook node Header Auth credential vs secret same hai? |
| n8n 404 | Published production workflow + correct Production URL? |
| VPS HTTPS not working | DNS A record, 80/443 ports, Caddy logs check karo |
| `npm run build` fail | TypeScript errors fix, Node version check |

## 12. Project development modules — easy to hard

| Stage | Module | Complete in starter? |
|---|---|---|
| 1 | Next.js frontend UI | ✅ |
| 2 | Next.js API backend | ✅ |
| 3 | MongoDB Atlas connection | ✅ (needs your Atlas URI) |
| 4 | Ahrefs CSV import mapping | ✅ (common keyword fields) |
| 5 | Keyword score / ranked results | ✅ (demo heuristic) |
| 6 | n8n webhook integration | ✅ (needs deployed n8n workflow) |
| 7 | Login + user-owned projects | ❌ add before public deployment |
| 8 | Large CSV jobs (storage + background worker) | ❌ |
| 9 | AI keyword clustering + SaaS Niche Hunter | ❌ |
| 10 | APK Niche Hunter + Content Website Niche Hunter | ❌ |
| 11 | Export reports, subscription/billing, team access | ❌ |

### Recommended order for your first week

**Day 1:** Node/VS Code install, `npm install`, local site open.  
**Day 2:** Atlas project + URI, test DB `/api/health`.  
**Day 3:** Example CSV upload, verify `keywords` collection.  
**Day 4:** `src/components/Dashboard.tsx` + API endpoints code samjho.  
**Day 5:** Scores change karo + custom CSV test karo.  
**Day 6:** n8n local or VPS setup; secure webhook test.  
**Day 7:** GitHub + Vercel deployment (public launch nahi until auth).

## Official learning docs

- Next.js App Router: https://nextjs.org/docs/app
- Next.js Route Handlers: https://nextjs.org/docs/app/getting-started/route-handlers
- MongoDB + Next.js: https://www.mongodb.com/docs/drivers/node-frameworks/next-integration/
- Atlas network security: https://www.mongodb.com/docs/atlas/security/ip-access-list/
- Vercel function payload limits: https://vercel.com/docs/functions/limitations
- n8n webhooks: https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/
- n8n Docker Compose VPS: https://docs.n8n.io/hosting/installation/server-setups/docker-compose/

**Remember:** Pehle 1st milestone achieve karo: local browser par CSV analyze ho, MongoDB mein records save hon. Uske baad n8n/Vercel/AI add karna easiest hoga.
