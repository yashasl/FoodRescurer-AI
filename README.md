# FoodRescue AI

**AI-Powered Smart Food Rescue, Redistribution & Surplus Marketplace**

A full-stack hackathon MVP connecting restaurants, NGOs, customers, and delivery partners to reduce food waste using Llama-based AI agents, deterministic matching, and real-time communication.

---

## Table of Contents

- [Overview](#overview)
- [Roles](#roles)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Manual Setup](#manual-setup)
- [Environment Variables](#environment-variables)
- [Demo Accounts](#demo-accounts)
- [Seed Data](#seed-data)
- [API Reference](#api-reference)
- [AI Agents](#ai-agents)
- [Features by Role](#features-by-role)
- [Worst-Case Handling](#worst-case-handling)

---

## Overview

FoodRescue AI bridges the gap between food surplus and food need:

- **Restaurants / Hotels** post surplus food after service — free donation or discounted sale
- **NGOs / Food Banks** receive free donated food and distribute it to people in need
- **Customers** purchase discounted surplus food from nearby restaurants
- **Delivery Partners** carry food from donor to NGO or customer
- **Admin** monitors the entire platform with AI-powered analytics

No ML training. Intelligence layer uses **Llama 3.2 via Ollama** + deterministic rules + MongoDB query patterns.

---

## Roles

| Role | Who | What they do |
|---|---|---|
| **DONOR** | Restaurant / Hotel / Canteen | Posts surplus food (free or sale), uses AI Cook Planner, coordinates with delivery |
| **RECEIVER** | NGO / Food Bank / Community Kitchen | Receives FREE donations, browses live feed, accepts AI matches, distributes to people |
| **CUSTOMER** | Individual buyer | Purchases discounted surplus food from the marketplace |
| **DELIVERY_PARTNER** | Logistics person | Picks up from donor, delivers to NGO or customer, chats with both parties |
| **ADMIN** | Platform operator | Full analytics, user management, AI insights, demand intelligence |

---

## Architecture

```
                     ┌─────────────────┐
                     │   SUPERVISOR     │
                     │  (Llama / Rules) │
                     └────────┬────────┘
                               │
          ┌──────────┬─────────┼──────────┬──────────┐
          ▼          ▼         ▼          ▼          ▼
      MATCHING    URGENCY   SAFETY    DEMAND     DELIVERY
       AGENT       AGENT    AGENT     AGENT       AGENT
          │          │         │          │          │
          └──────────┴─────────┴──────────┴──────────┘
                               │
                           MongoDB
                               │
          ┌──────────┬─────────┼──────────┬──────────┐
          ▼          ▼         ▼          ▼          ▼
        DONOR    RECEIVER  CUSTOMER  DELIVERY    ADMIN
```

**Backend:** Node.js / Express / MongoDB / Socket.IO  
**AI Engine:** Python / FastAPI / LangChain / Ollama (Llama 3.2)  
**Frontend:** React 19 / Vite / Tailwind CSS 4 / Leaflet maps  

---

## Tech Stack

### Frontend
| Package | Version | Purpose |
|---|---|---|
| React | 19 | UI framework |
| Vite | 8 | Build tool |
| Tailwind CSS | 4 | Styling |
| React Router | 7 | Routing |
| Leaflet + react-leaflet | 1.9 / 5.0 | OpenStreetMap maps |
| Socket.IO Client | 4.8 | Real-time chat + notifications |
| Lucide React | latest | Icons |
| Axios | 1.20 | HTTP client |

### Backend
| Package | Version | Purpose |
|---|---|---|
| Express | 5 | Web framework |
| Mongoose | 9 | MongoDB ODM |
| Socket.IO | 4.8 | Real-time events |
| JWT | 9 | Authentication |
| bcryptjs | 3 | Password hashing |
| Axios | 1.20 | AI engine proxy |

### AI Engine
| Package | Version | Purpose |
|---|---|---|
| FastAPI | 0.111 | API framework |
| LangChain | 0.3 | LLM orchestration |
| LangGraph | 0.2 | Agent workflow |
| Pydantic | 2 | Schema validation |
| PyMongo | 4 | MongoDB queries |
| httpx | 0.28 | Ollama client |

---

## Project Structure

```
food rescue/
├── start.bat                  ← Double-click to start everything
├── README.md
│
├── frontend/                  ← React + Vite app (port 5173)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── AIChat.jsx
│   │   │   ├── donor/
│   │   │   │   ├── DonorDashboard.jsx
│   │   │   │   ├── PostFood.jsx
│   │   │   │   └── CookingPlan.jsx
│   │   │   ├── receiver/
│   │   │   │   ├── ReceiverDashboard.jsx
│   │   │   │   └── RequestFood.jsx
│   │   │   ├── customer/
│   │   │   │   ├── CustomerDashboard.jsx
│   │   │   │   ├── Marketplace.jsx
│   │   │   │   └── MyOrders.jsx
│   │   │   ├── delivery/
│   │   │   │   └── DeliveryDashboard.jsx
│   │   │   └── admin/
│   │   │       ├── AdminDashboard.jsx
│   │   │       └── AdminUsers.jsx
│   │   ├── components/
│   │   │   ├── Navbar.jsx         ← Notifications bell + chat badge
│   │   │   ├── MapView.jsx        ← Leaflet/OpenStreetMap wrapper
│   │   │   ├── ChatWindow.jsx     ← Floating real-time chat
│   │   │   ├── LiveFoodFeed.jsx   ← Auto-refreshing food listings
│   │   │   ├── AICard.jsx
│   │   │   ├── StatCard.jsx
│   │   │   └── UrgencyBadge.jsx
│   │   └── context/
│   │       └── AuthContext.jsx    ← JWT + Socket.IO lifecycle
│   └── .env                       ← VITE_BACKEND_URL
│
├── backend/                   ← Node/Express API (port 5000)
│   ├── src/
│   │   ├── server.js              ← Express + Socket.IO setup
│   │   ├── seed.js                ← Demo data seeder
│   │   ├── middleware/
│   │   │   └── auth.js            ← JWT authenticate + authorize
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── FoodListing.js
│   │   │   ├── FoodRequest.js
│   │   │   ├── Match.js
│   │   │   ├── Delivery.js
│   │   │   ├── Transaction.js
│   │   │   └── Notification.js
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── food.js
│   │       ├── requests.js
│   │       ├── orders.js
│   │       ├── delivery.js
│   │       ├── chat.js            ← Real-time chat (Socket.IO)
│   │       ├── ai.js              ← AI engine proxy
│   │       ├── admin.js
│   │       └── notifications.js
│   └── .env
│
└── ai-engine/                 ← Python/FastAPI AI service (port 8000)
    ├── main.py                    ← FastAPI app + all endpoints
    ├── config.py
    ├── llm_client.py              ← Ollama client with fallback
    ├── requirements.txt
    └── agents/
        ├── urgency_agent.py       ← CRITICAL / URGENT / NORMAL
        ├── safety_agent.py        ← LOW / MODERATE / HIGHER risk
        ├── matching_agent.py      ← Deterministic scoring + LLM
        ├── cooking_plan_agent.py  ← Pre-cooking estimation
        ├── impact_agent.py        ← Platform impact stats
        ├── demand_agent.py        ← Historical pattern analysis
        └── chat_agent.py          ← Role-aware AI assistant
```

---

## Prerequisites

| Requirement | Version | Download |
|---|---|---|
| Node.js | 18+ | https://nodejs.org |
| Python | 3.10+ | https://python.org |
| MongoDB | 6+ | https://mongodb.com/try/download/community |
| Ollama (optional) | latest | https://ollama.com |

> **Without Ollama:** The app works fully in rule-based fallback mode. All AI analysis uses deterministic logic. The UI shows "Rule-based" badge instead of "AI".

---

## Quick Start

**Double-click `start.bat`** from the project root.

It will:
1. Check Node.js and Python are installed
2. Install all dependencies if missing (first run only)
3. Launch Backend, AI Engine, and Frontend in separate windows
4. Open `http://localhost:5173` in your browser

```
Frontend  → http://localhost:5173
Backend   → http://localhost:5000
AI Engine → http://localhost:8000
API Docs  → http://localhost:8000/docs
```

---

## Manual Setup

If you prefer to start each service individually:

### 1. MongoDB
Make sure MongoDB is running on port 27017:
```
mongod --dbpath /your/data/path
```

### 2. Backend
```
cd backend
npm install
npm run dev
```

### 3. AI Engine
```
cd ai-engine
python -m venv venv
venv\Scripts\activate          (Windows)
source venv/bin/activate        (Mac/Linux)
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. Frontend
```
cd frontend
npm install
npm run dev
```

### 5. Ollama (optional — for real LLM responses)
```
ollama pull llama3.2
ollama serve
```

---

## Environment Variables

### Backend — `backend/.env`

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/foodrescue
JWT_SECRET=your_secret_key_here
OLLAMA_URL=http://localhost:11434
LLM_MODEL=llama3.2
AI_ENGINE_URL=http://localhost:8000
NODE_ENV=development
```

### AI Engine — `ai-engine/.env`

```env
MONGO_URI=mongodb://localhost:27017/foodrescue
OLLAMA_URL=http://localhost:11434
LLM_MODEL=llama3.2
PORT=8000
```

### Frontend — `frontend/.env`

```env
VITE_BACKEND_URL=http://localhost:5000
```

---

## Demo Accounts

All accounts use password: **`Demo@1234`**

| Email | Role | Description |
|---|---|---|
| `donor@demo.com` | DONOR | Restaurant / Hotel owner |
| `receiver@demo.com` | RECEIVER | NGO / Food Bank |
| `customer@demo.com` | CUSTOMER | Individual buyer |
| `delivery@demo.com` | DELIVERY_PARTNER | Logistics driver |
| `admin@demo.com` | ADMIN | Platform administrator |

---

## Seed Data

Populate the database with realistic demo data:

```
cd backend
npm run seed
```

This creates:
- 5 donors (restaurants/hotels)
- 8 receivers (NGOs, food banks)
- 10 customers
- 5 delivery partners
- 1 admin
- 25+ food listings with varying urgency levels
- 20 food requests
- 15 matches
- 10 deliveries
- 20+ historical transactions (for AI demand analysis)

---

## API Reference

All endpoints require `Authorization: Bearer <token>` except auth routes.

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |

### Food Listings
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/food` | DONOR | Post surplus food |
| GET | `/api/food` | All | Get available listings |
| GET | `/api/food/my` | DONOR | Donor's own listings |
| GET | `/api/food/marketplace` | CUSTOMER | Sale listings only |
| GET | `/api/food/live-suggestions` | CUSTOMER | Live feed (sale) |
| GET | `/api/food/donation-feed` | RECEIVER | Live feed (free) |
| PATCH | `/api/food/:id` | DONOR/ADMIN | Update listing |

### Requests & Matching
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/requests` | RECEIVER | Submit food request + AI match |
| GET | `/api/requests/my` | RECEIVER | My requests |
| GET | `/api/requests/matches` | RECEIVER | AI-proposed matches |
| POST | `/api/requests/matches/:id/accept` | RECEIVER | Accept a match |
| POST | `/api/requests/matches/:id/reject` | RECEIVER | Reject a match |

### Orders (Customer marketplace)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/orders` | CUSTOMER | Buy surplus food |
| GET | `/api/orders/my` | CUSTOMER | My order history |

### Delivery
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/delivery/available` | DELIVERY_PARTNER | Available jobs |
| GET | `/api/delivery/my` | DELIVERY_PARTNER | My deliveries |
| POST | `/api/delivery/:id/accept` | DELIVERY_PARTNER | Accept a job |
| POST | `/api/delivery/:id/status` | DELIVERY_PARTNER | Update status |

### Chat (Real-time)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/chat/rooms` | My chat rooms |
| GET | `/api/chat/:roomId` | Get messages |
| POST | `/api/chat/:roomId` | Send message |

Socket.IO events:
- `join(userId)` — join personal notification room
- `chat:join(roomId)` — join a chat room
- `chat:leave(roomId)` — leave a chat room
- `chat:message` — incoming message
- `chat:notification` — new unread chat notification

### AI Engine (via backend proxy at `/api/ai/`)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/analyze-food` | Urgency + safety analysis |
| POST | `/api/ai/chat` | Role-aware AI assistant |
| POST | `/api/ai/cooking-plan` | Pre-cooking estimation |
| GET | `/api/ai/impact` | Platform impact stats |
| GET | `/api/ai/demand-insights` | Historical demand patterns |

### Admin
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | ADMIN | Platform-wide stats |
| GET | `/api/admin/users` | ADMIN | All users |
| GET | `/api/admin/listings` | ADMIN | All food listings |

---

## AI Agents

All agents work in **rule-based fallback mode** when Ollama is unavailable.

### Urgency Agent
- **Input:** `preparedAt`, `availableUntil`, `currentTime`
- **Output:** `CRITICAL` (≤90 min or ≥6h old) / `URGENT` (≤240 min or ≥4h old) / `NORMAL`
- **LLM role:** Natural language explanation only — never calculates timestamps

### Safety Agent
- **Input:** food name, type, age, storage type, notes
- **Output:** `LOW` / `MODERATE` / `HIGHER` risk
- **Always includes:** "Advisory only. Receiver must inspect food before acceptance."
- **Never certifies** food as safe

### Matching Agent
- **Scoring weights:** food type (30) + quantity (20) + distance (20) + time (15) + urgency (10) + reliability (5)
- **LLM role:** Explains top match in natural language — never invents users or records
- **Output:** top 5 candidates ranked 0–100

### Cooking Plan Agent
- **Input:** meal type, area, event type, expected guests, donor's historical average
- **Logic:** base × day multiplier × time slot multiplier + 10% buffer
- **LLM role:** Friendly explanation, suggests listing surplus on platform

### Impact Agent
- All numbers come from **real MongoDB aggregations** — never fabricated
- Calculates: servings rescued, kg saved, CO₂ equivalent avoided

### Demand Agent
- Uses **historical transaction data** — labeled "HISTORICAL PATTERN", not ML prediction
- Groups by: area, day of week, time slot, food type

### Chat Agent
- Role-aware system prompts for each of the 5 user types
- Falls back gracefully when Ollama is unavailable

---

## Features by Role

### DONOR (Restaurant / Hotel)
- Post surplus food with food type, quantity, storage, availability window
- Choose: free donation → NGO/receiver, or discounted sale → customers
- AI Cook Planner — estimates how much to cook before service
- AI urgency + safety analysis on every listing
- Map view of all active listings
- Chat with delivery partners
- Cancel listings that won't be picked up
- Alerts for urgent/expiring listings

### RECEIVER (NGO / Food Bank)
- Live donation feed (auto-refreshes every 20s) — free food only
- AI-recommended matches with scoring explanation
- Accept / reject matches with one click
- Chat with donor before accepting
- Map showing donor location vs. your location
- Track requests: PENDING → MATCHED → ACCEPTED → FULFILLED
- Post food requests — AI finds matching donors
- Worst-case guidance for failed or cancelled matches

### CUSTOMER (Individual Buyer)
- Live surplus marketplace feed (auto-refreshes every 20s) — sale items only
- Grid view and map view of listings
- Filter by food type, max price, search
- Buy with quantity selector — "Demo Payment Successful"
- Map showing restaurant location
- Chat with restaurant to ask questions
- Order history with status tracking
- Worst-case handling: sold-out detection, cancelled order guidance

### DELIVERY PARTNER
- Available jobs queue — see pickup, drop, distance, ETA, urgency
- Accept job → Mark Picked Up → Out for Delivery → Mark Delivered
- Chat with donor (restaurant) and receiver/customer separately
- Per-delivery route map with pickup→drop line
- Area overview map of all active deliveries
- Status badge tracking

### ADMIN
- Platform stats: users, active listings, urgent items, completed transactions
- AI impact panel: servings rescued, kg saved, CO₂ avoided, LLM insight
- Demand intelligence: historical patterns by area/day/food type
- Food rescued bar chart (last 7 days)
- Transaction breakdown by food type
- Full user table with search, role filter, reliability score

---

## Worst-Case Handling

| Scenario | What happens |
|---|---|
| Ollama unavailable | All agents fall back to deterministic rules; UI shows "Rule-based" badge |
| Food expires before pickup | Listing auto-marked EXPIRED; donor shown tip to list earlier next time |
| No delivery partner available | Donor can chat directly or admin assigns manually |
| Match rejected by receiver | AI re-proposes next best candidate automatically |
| Item sells out during checkout | Customer sees "Sold Out" message with suggestion to browse more |
| AI engine down | Backend catches errors, returns rule-based fallback with `fallback: true` flag |
| MongoDB slow / timeout | All agents have 3s connection timeout; return cached/empty data gracefully |
| Invalid food data | Pydantic validation on AI engine; Express validation on backend |
| Expired JWT | Auto-redirect to login; token cleared from localStorage |
| No food available for receiver | Request stays PENDING; receiver notified when new listings match |

---

## License

MIT — built for hackathon demonstration purposes.

> **Note:** Demo payment is not a real payment gateway. No real financial transactions are processed. Food safety assessments are advisory only and must not replace physical inspection.
