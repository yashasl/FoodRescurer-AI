# FoodRescue

FoodRescue moves surplus meals from kitchens to people who will eat them, before they spoil.

| Role | What they do |
|---|---|
| Kitchen | Posts surplus food, free or at a low price, and plans how much to cook |
| Organisation | Asks for food and gets the three best matches, with the reasons |
| Customer | Buys surplus meals nearby |
| Courier | Takes jobs and carries food from kitchen to door |
| Admin | Watches the whole platform and can pause accounts |

Updates, messages and job lists refresh live. Listings and trips are shown on OpenStreetMap.

## Run it

You need Node.js 24 or newer. There is no separate database to install.

```sh
npm install
npm run seed    # optional demo data
npm run dev     # open http://localhost:5173
```

The demo accounts are `meera` and `arjun` (kitchens), `asha` (organisation), `kabir` (customer), `ravi` (courier) and `nila` (admin). Each signs in as `name@demo.test` with the password `rescue-demo`. Seeding only works on an empty database.

To serve the built app from one port:

```sh
npm run build
npm start       # open http://localhost:4000
```

Nobody can sign up as an admin. Create one from the command line:

```sh
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long password' npm run create-admin -w server
```

Settings are optional. Copy `server/.env.example` to `server/.env` to change them.

## How decisions are made

Urgency, handling advice, matching and cook planning are plain rules in [`server/src/rules.ts`](server/src/rules.ts), so every result can be explained and tested.

- **Urgency:** critical at 90 minutes or less, urgent at 4 hours or less. Food that is not chilled also becomes urgent 4 hours after cooking and critical after 6.
- **Matching, out of 100:** diet 30, servings 20, distance 20, time 15, urgency 10, kitchen reliability 5. Food that breaks the requested diet is never offered.
- **Cook planner:** starts from expected or usual guests, adjusts for the weekday, and trims what the kitchen usually has left over.

If you run [Ollama](https://ollama.com), set `OLLAMA_URL` and a local model will word the explanations and answer questions in the assistant. It never changes a score or a level. Without it, the app answers from live data and its rules.

Handling advice is guidance, not a food safety certificate. Always inspect food before serving it.

## Code

```text
server/   Fastify API, SQLite storage, live updates over server-sent events
web/      React interface, built with Vite
```

```sh
npm test            # server tests
npm run typecheck   # both parts
```

## Good to know

- No money moves through the app. Customers pay the kitchen directly.
- Live updates are held in memory, so run a single server process.
- Behind HTTPS, set `NODE_ENV=production` so session cookies are only sent securely.

## Credits

The idea and the first version are by [Ritesh-022](https://github.com/Ritesh-022). Version 2 is a full rewrite; the original code is in the git history.
