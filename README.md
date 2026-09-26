# 🍱 FoodRescue AI

<p align="center">

![React](https://img.shields.io/badge/React-19-blue)
![Node.js](https://img.shields.io/badge/Node.js-Express-green)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-brightgreen)
![Python](https://img.shields.io/badge/Python-FastAPI-yellow)
![Llama](https://img.shields.io/badge/Llama-AI%20Agents-purple)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Real--time-black)
![Leaflet](https://img.shields.io/badge/Leaflet-Maps-orange)
![Status](https://img.shields.io/badge/Status-Active-brightgreen)

</p>

**FoodRescue AI** is an intelligent food rescue, redistribution, and surplus marketplace platform that connects restaurants and hotels with NGOs, food banks, customers, and delivery partners — powered by Llama-based AI agents, real-time chat, and live OpenStreetMap integration.

The platform reduces food waste by enabling restaurants to post surplus food within seconds, letting NGOs claim free donations, customers purchase discounted surplus food, and delivery partners coordinate pickups — all driven by deterministic AI matching, urgency scoring, and safety advisory assessments.

This project is designed for hackathon demonstrations, smart food redistribution prototyping, AI-agent research, and IoT-scale food supply chain experiments. It combines web-based inventory tracking, real-time logistics coordination, and local LLM reasoning into one practical and meaningful solution.

---

## 📌 Overview

FoodRescue AI transforms surplus food management into a data-driven, socially impactful system where food availability, pickup logistics, and ingredient planning can be monitored and acted upon intelligently.

The system includes:

- Secure user registration and role-based login
- Five stakeholder roles with dedicated dashboards
- Live food listing feed with 20-second auto-refresh and socket-driven updates
- AI-powered urgency, safety, and matching analysis per food listing
- Real-time chat between all parties via Socket.IO
- OpenStreetMap / Leaflet maps on every key page
- Delivery partner job queue with optimistic UI and live socket updates
- Admin analytics dashboard with AI impact summaries
- Pre-cooking AI estimation for restaurants
- Historical demand and surplus pattern analysis

---

## 🎯 Motivation and Problem Statement

Food businesses prepare more than they serve. Leftover food is often discarded at the end of service because there is no fast, reliable system to redistribute it. On the other side, NGOs and food banks frequently lack sufficient stock, and customers miss out on affordable fresh meals.

This project was built to bridge that gap by combining:

- digital surplus food listing and real-time discovery
- AI-assisted matching between donors and receivers
- delivery coordination between restaurants, NGOs, and customers
- urgency and safety advisory analysis using local LLM agents
- live socket-based communication for all parties

The goal is to reduce food waste, improve access to affordable food, and make surplus redistribution faster and more transparent.

---

## ✨ Key Features

### Core Features

- User registration, login, and session-based access control with JWT
- Five stakeholder roles: DONOR, RECEIVER, CUSTOMER, DELIVERY_PARTNER, ADMIN
- Post surplus food in seconds — free donation or discounted sale
- AI urgency analysis: CRITICAL / URGENT / NORMAL based on food age and deadline
- AI safety advisory: LOW / MODERATE / HIGHER risk per listing
- AI matching agent: deterministic scoring across food type, quantity, distance, time, urgency, and reliability
- Live food listing feed with socket-triggered instant refresh
- Real-time person-to-person chat with contact history
- In-app chat toast notifications when messages arrive
- OpenStreetMap / Leaflet maps on donor, receiver, customer, delivery, and marketplace pages
- Pickup-to-drop route lines on delivery maps
- Auto-fetched role detection on login by email
- Live email uniqueness check during registration
- Delivery partner job queue with atomic accept guard
- Delivery job auto-created on every customer order and NGO match acceptance
- Notification bell with real-time unread count
- Admin dashboard with AI impact panel and demand intelligence
- AI Cook Planner for restaurants — estimates how much to cook before service
- Backfill repair script for existing accepted matches with no delivery record

### Additional Highlights

- Graceful fallback to rule-based logic when Ollama is unavailable
- UI clearly shows "Rule-based" badge when LLM is offline
- Socket.IO events: order:placed, listing:new, delivery:accepted, delivery:statusUpdate, chat:message, chat:notification
- Single shared socket instance per session — no duplicate listeners
- Optimistic UI on delivery accept — immediate visual update before server confirmation
- Homepage with customer perspective, role cards, how-it-works, and live-style sample cards
- Seed data script and one-time delivery repair script included

---

## 🏗️ System Architecture

The project follows a three-service layered architecture connecting hardware-ready APIs, backend logic, AI agents, and a React frontend.

```text
React Frontend (Vite + Tailwind + Leaflet)
│
▼
Node.js / Express Backend (port 5000)
│
├── MongoDB (Mongoose ODM)
├── Socket.IO (real-time events)
├── JWT Authentication
├── REST APIs (food, requests, orders, delivery, chat, admin)
│
▼
Python FastAPI AI Engine (port 8000)
│
├── Urgency Agent
├── Safety Agent
├── Matching Agent
├── Cooking Plan Agent
├── Impact Agent
├── Demand Agent
└── Chat Agent (role-aware LLM assistant)
│
▼
Ollama — Llama 3.2 (local LLM, port 11434)
```

This architecture enables the platform to:

- post and discover food listings in real time
- analyze urgency and safety with deterministic rules and optional LLM explanations
- match NGOs with available donors using weighted scoring
- coordinate delivery logistics with live status updates
- provide an AI assistant that understands each user's role
- track and display impact statistics from real database records

---

## 🧰 Tech Stack

### Frontend

- React 19
- Vite 8
- Tailwind CSS 4
- React Router 7
- Leaflet + react-leaflet (OpenStreetMap)
- Socket.IO Client 4.8
- Lucide React (icons)
- Axios

### Backend

- Node.js
- Express 5
- MongoDB (Mongoose 9)
- Socket.IO 4.8
- JSON Web Token (JWT)
- bcryptjs
- Axios

### AI Engine

- Python 3.10+
- FastAPI
- LangChain 0.3
- LangGraph 0.2
- Pydantic 2
- PyMongo 4
- httpx

### AI Model

- Ollama
- Llama 3.2 (local, configurable via env)

### Database

- MongoDB (primary data store)
- SQLite not used — all data in MongoDB via Mongoose

### Real-time

- Socket.IO (bidirectional events for chat, delivery, listings, orders)

---

## 📁 Repository Structure

```text
food rescue/
├── start.bat                          # Double-click to launch all services
├── README.md                          # This file
├── .gitignore
│
├── frontend/                          # React + Vite app (port 5173)
│   ├── src/
│   │   ├── App.jsx                    # Router with all role-based routes
│   │   ├── api.js                     # Axios instance with JWT interceptor
│   │   ├── index.css
│   │   ├── main.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx        # Auth state + shared Socket.IO instance
│   │   ├── components/
│   │   │   ├── Navbar.jsx             # Role nav, notification bell, chat badge, toast
│   │   │   ├── MapView.jsx            # Leaflet/OpenStreetMap reusable wrapper
│   │   │   ├── ChatWindow.jsx         # Floating real-time chat with contacts list
│   │   │   ├── LiveFoodFeed.jsx       # Socket + polling live listing feed
│   │   │   ├── AICard.jsx             # AI result card with LLM/rule badge
│   │   │   ├── StatCard.jsx           # KPI card component
│   │   │   └── UrgencyBadge.jsx       # CRITICAL / URGENT / NORMAL badge
│   │   └── pages/
│   │       ├── Home.jsx               # Public landing page
│   │       ├── Login.jsx              # Email-first login with auto role detect
│   │       ├── Register.jsx           # Role card selector + live email check
│   │       ├── AIChat.jsx             # Role-aware LLM assistant page
│   │       ├── donor/
│   │       │   ├── DonorDashboard.jsx
│   │       │   ├── PostFood.jsx
│   │       │   └── CookingPlan.jsx
│   │       ├── receiver/
│   │       │   ├── ReceiverDashboard.jsx
│   │       │   └── RequestFood.jsx
│   │       ├── customer/
│   │       │   ├── CustomerDashboard.jsx
│   │       │   ├── Marketplace.jsx    # Grid + Map toggle view
│   │       │   └── MyOrders.jsx
│   │       ├── delivery/
│   │       │   └── DeliveryDashboard.jsx
│   │       └── admin/
│   │           ├── AdminDashboard.jsx
│   │           └── AdminUsers.jsx
│   ├── .env                           # VITE_BACKEND_URL
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/                           # Node/Express API (port 5000)
│   ├── src/
│   │   ├── server.js                  # Express + Socket.IO setup
│   │   ├── seed.js                    # Demo data seeder
│   │   ├── repair-deliveries.js       # One-time backfill for missing delivery records
│   │   ├── middleware/
│   │   │   └── auth.js                # JWT authenticate + authorize
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── FoodListing.js
│   │   │   ├── FoodRequest.js
│   │   │   ├── Match.js
│   │   │   ├── Delivery.js
│   │   │   ├── Transaction.js
│   │   │   └── Notification.js
│   │   └── routes/
│   │       ├── auth.js                # Register, login, check-email, /me
│   │       ├── food.js                # Listings, marketplace, live feeds
│   │       ├── requests.js            # Receiver requests + AI matching
│   │       ├── orders.js              # Customer orders + delivery creation
│   │       ├── delivery.js            # Delivery partner job queue
│   │       ├── chat.js                # Real-time chat (MongoDB-persisted)
│   │       ├── ai.js                  # AI engine proxy routes
│   │       ├── admin.js               # Admin stats + user management
│   │       └── notifications.js       # Per-user notifications
│   ├── .env
│   ├── .env.example
│   └── package.json
│
└── ai-engine/                         # Python FastAPI AI service (port 8000)
    ├── main.py                        # FastAPI app + all AI endpoints
    ├── config.py                      # Env config
    ├── llm_client.py                  # Ollama client with graceful fallback
    ├── requirements.txt
    └── agents/
        ├── urgency_agent.py           # CRITICAL / URGENT / NORMAL
        ├── safety_agent.py            # LOW / MODERATE / HIGHER
        ├── matching_agent.py          # Weighted deterministic scoring + LLM
        ├── cooking_plan_agent.py      # Pre-cooking estimation
        ├── impact_agent.py            # Real MongoDB impact stats
        ├── demand_agent.py            # Historical pattern analysis
        └── chat_agent.py              # Role-aware assistant
```

---

## 🧠 Core Functional Modules

### 1. Authentication and Role Module

The auth system handles:

- new user registration with live email uniqueness check
- login with auto-detected role by email (no manual role selection)
- JWT-based session management with 7-day expiry
- role-based route protection on both frontend and backend
- separate dashboards for each of the five roles

### 2. Food Listing Module

This module supports:

- posting surplus food with name, type, quantity, unit, storage, dates, location, and donation type
- AI urgency and safety analysis triggered automatically on post
- free donation or discounted sale listing types
- live feed endpoint for customers (sale only) and receivers (free only)
- socket emit on every new listing so all live feeds refresh instantly

### 3. Matching and Request Module

This module is responsible for:

- receivers submitting food requests with quantity, deadline, and location
- AI matching agent scoring available food against each request
- storing top 3 match candidates with score breakdown
- accept / reject actions on proposed matches
- auto-creation of delivery record when a match is accepted

### 4. Order and Delivery Module

This module provides:

- customer purchase flow with quantity selection and demo payment
- delivery record created on every customer order
- delivery job queue for partners with unassigned ASSIGNED status
- atomic accept guard preventing two partners from claiming the same job
- step-by-step delivery status: ACCEPTED → PICKED_UP → OUT_FOR_DELIVERY → DELIVERED
- socket broadcasts on every status change so all dashboards update live

### 5. Chat Module

The real-time chat system includes:

- MongoDB-persisted messages per room
- contacts list auto-built from delivery, match, and order relationships
- socket-based message delivery to both sender and recipient
- chat:notification event to recipient's personal room for toast display
- unread count tracked per recipient in MongoDB
- floating ChatWindow component usable on any dashboard page

### 6. AI Engine Module

The AI engine uses local Llama via Ollama to:

- assess urgency from food age and deadline with deterministic thresholds
- generate advisory safety risk levels from storage, food type, and age
- score match candidates across six weighted dimensions
- estimate cooking quantities based on donor history and demand patterns
- calculate platform impact from real MongoDB aggregations
- provide role-aware conversational assistance for all five user types
- fall back to deterministic rules when Ollama is unavailable

### 7. Admin and Analytics Module

The admin dashboard provides:

- platform-wide user counts by role
- active listings and urgent item counts
- completed transactions and food rescued totals
- AI-generated impact insight from real data
- historical demand patterns labeled as HISTORICAL PATTERN
- food rescued bar chart over the last seven days
- transaction breakdown by food type

---

## 🗄️ Database Design

The system uses MongoDB with Mongoose ODM. All collections include timestamps.

### Main Collections

#### users

Stores user profile data:

- name, email, password (bcrypt hashed)
- role (DONOR / RECEIVER / CUSTOMER / DELIVERY_PARTNER / ADMIN)
- phone, organization, address
- location (lat, lng)
- reliabilityScore (0–10)
- completedTransactions, cancelledTransactions
- avgCustomers (donor-specific, used by AI Cook Planner)

#### foodlistings

Stores food listing records:

- donorId, foodName, foodType, category
- quantity, unit, preparedAt, availableUntil
- storageType, location, latitude, longitude
- donationType (FREE / SALE), pricePerServing
- status (AVAILABLE / MATCHED / RESERVED / COMPLETED / EXPIRED / SOLD_OUT)
- urgency (NORMAL / URGENT / CRITICAL)
- riskLevel (LOW / MODERATE / HIGHER)
- aiAnalysis (full AI response object)

#### foodrequests

Stores receiver food requests:

- receiverId, foodType, quantity, unit
- requiredBefore, location, latitude, longitude
- beneficiaries, specialRequirements
- status (PENDING / MATCHED / ACCEPTED / FULFILLED / CANCELLED)

#### matches

Stores AI-proposed matches:

- foodId, receiverId, customerId, requestId
- matchType (DONATION / SALE)
- score (0–100), factors (six weighted dimensions)
- reason, warnings
- status (PROPOSED / ACCEPTED / REJECTED / COMPLETED / CANCELLED)

#### deliveries

Stores delivery jobs:

- matchId, foodId, donorId, receiverId, customerId, partnerId
- pickup, pickupLat, pickupLng, drop, dropLat, dropLng
- status (ASSIGNED / ACCEPTED / PICKED_UP / OUT_FOR_DELIVERY / DELIVERED / FAILED)
- etaMinutes, distanceKm, urgency, completedAt

#### transactions

Stores completed orders and donations:

- donorId, receiverId, customerId, deliveryPartnerId
- foodId, matchId, deliveryId
- transactionType (DONATION / SALE)
- quantity, amount, status
- foodName, foodType, area, dayOfWeek, timeSlot (used for demand analysis)

#### notifications

Stores system notifications per user:

- userId, title, message
- type (MATCH / DELIVERY / URGENT / SYSTEM / AI / ORDER)
- read (boolean)

#### messages (chat)

Stores chat messages per room:

- roomId (sorted userId pair joined by underscore)
- senderId, senderName, senderRole
- recipientId, text, read

---

## 🌐 API Endpoints

### Authentication Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Public homepage |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| POST | `/api/auth/check-email` | Check email existence and return role |

### Food Listing Routes

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/food` | DONOR | Post surplus food + trigger AI analysis |
| GET | `/api/food` | All | All available listings |
| GET | `/api/food/my` | DONOR | Donor's own listings |
| GET | `/api/food/marketplace` | CUSTOMER | Sale listings only |
| GET | `/api/food/live-suggestions` | CUSTOMER | Live feed for customer dashboard |
| GET | `/api/food/donation-feed` | RECEIVER | Live free donation feed |
| PATCH | `/api/food/:id` | DONOR / ADMIN | Update listing status or fields |

### Request and Matching Routes

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/requests` | RECEIVER | Submit food request + trigger AI match |
| GET | `/api/requests/my` | RECEIVER | My requests |
| GET | `/api/requests/matches` | RECEIVER | AI-proposed matches |
| POST | `/api/requests/matches/:id/accept` | RECEIVER | Accept match + create delivery |
| POST | `/api/requests/matches/:id/reject` | RECEIVER | Reject match |

### Order Routes

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/orders` | CUSTOMER | Buy surplus + create delivery job |
| GET | `/api/orders/my` | CUSTOMER | My order history |

### Delivery Routes

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/delivery/available` | DELIVERY_PARTNER | Unassigned jobs |
| GET | `/api/delivery/my` | DELIVERY_PARTNER | My deliveries |
| POST | `/api/delivery/:id/accept` | DELIVERY_PARTNER | Accept job (atomic guard) |
| POST | `/api/delivery/:id/status` | DELIVERY_PARTNER | Update status |

### Chat Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/chat/unread/count` | Total unread message count |
| GET | `/api/chat/contacts` | Role-aware contact list |
| GET | `/api/chat/:roomId` | Fetch messages in room |
| POST | `/api/chat/:roomId` | Send message + socket emit |

### AI Routes (proxy to Python engine)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/analyze-food` | Urgency + safety analysis |
| POST | `/api/ai/chat` | Role-aware AI assistant |
| POST | `/api/ai/cooking-plan` | Pre-cooking quantity estimate |
| GET | `/api/ai/impact` | Platform impact stats |
| GET | `/api/ai/demand-insights` | Historical demand patterns |

### Admin Routes

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | ADMIN | Platform-wide statistics |
| GET | `/api/admin/users` | ADMIN | All users with search and filter |
| GET | `/api/admin/listings` | ADMIN | All food listings |

### Notification Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notifications` | Get recent notifications |
| PATCH | `/api/notifications/:id/read` | Mark one as read |
| PATCH | `/api/notifications/read-all` | Mark all as read |

---

## 📡 Socket.IO Events

### Server-emitted events

| Event | Trigger | Payload |
|---|---|---|
| `chat:message` | Message sent to a room | Full message object |
| `chat:notification` | Message received by recipient | from, fromRole, text, roomId |
| `order:placed` | Customer places order | foodId |
| `listing:new` | Donor posts food | listingId, foodName, donationType |
| `delivery:accepted` | Partner accepts job | deliveryId, partnerId |
| `delivery:statusUpdate` | Status updated | deliveryId, status, partnerId |

### Client-emitted events

| Event | Purpose |
|---|---|
| `join(userId)` | Join personal notification room |
| `chat:join(roomId)` | Join a chat room |
| `chat:leave(roomId)` | Leave a chat room |

---

## 🤖 AI Agent Details

All agents work in rule-based fallback mode when Ollama is unavailable. The UI shows a "Rule-based" badge instead of "AI".

### Urgency Agent

- Input: preparedAt, availableUntil, currentTime
- CRITICAL: time remaining ≤ 90 minutes or food age ≥ 6 hours
- URGENT: time remaining ≤ 240 minutes or food age ≥ 4 hours
- NORMAL: everything else
- LLM role: natural language explanation only — never calculates timestamps

### Safety Agent

- Input: food name, type, age, storage type, notes
- Deterministic rule scoring on age, storage, food type, and high-risk keywords
- Output: LOW / MODERATE / HIGHER
- Always appends: "Advisory only. Receiver must inspect food before acceptance."
- Never certifies food as safe

### Matching Agent

- Scoring weights: food type (30) + quantity (20) + distance (20) + time (15) + urgency (10) + reliability (5)
- Returns top 5 candidates ranked 0–100 with factor breakdown
- LLM role: explains top match in natural language — never invents users or records
- Uses Haversine formula for distance calculation

### Cooking Plan Agent

- Input: meal type, area, event type, expected guests, donor's historical average
- Logic: base estimate × day multiplier × time slot multiplier + 10 percent buffer
- Queries donor's own historical transaction data from MongoDB
- LLM role: friendly explanation, suggests listing surplus on the platform

### Impact Agent

- All numbers come from real MongoDB aggregations — never fabricated
- Calculates: servings rescued, kg food waste avoided, CO₂ equivalent
- LLM role: 2-sentence summary celebrating real impact

### Demand Agent

- Uses historical transaction data — clearly labeled HISTORICAL PATTERN, not ML
- Groups by area, day of week, time slot, food type
- LLM role: explains observed patterns to admin

### Chat Agent

- Role-aware system prompts for all five user types
- Falls back to a helpful static response when Ollama is unavailable
- Keeps responses under four sentences for practical usefulness

---

## 🚀 Installation Guide

### Prerequisites

Before running the project, ensure you have:

- Node.js 18 or newer
- Python 3.10 or newer
- MongoDB 6 running on localhost:27017
- Ollama installed (optional — for real LLM responses)
- pip

### Step 1: Clone the repository

```bash
git clone <repository-url>
cd "food rescue"
```

### Step 2: Run everything with start.bat (Windows)

Double-click **start.bat** from the project root.

It will:

1. Check Node.js and Python are installed
2. Install all dependencies if missing (first run only)
3. Launch Backend, AI Engine, and Frontend in separate windows
4. Open http://localhost:5173 in your browser

### Step 3: Manual setup (if preferred)

**Backend**

```bash
cd backend
npm install
npm run dev
```

**AI Engine**

```bash
cd ai-engine
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

**Ollama (optional)**

```bash
ollama pull llama3.2
ollama serve
```

---

## ▶️ How to Use the Project

1. Open the browser at http://localhost:5173
2. The homepage shows the platform overview and role cards
3. Register a new account and select your role, or use a demo account
4. Log in — your role is detected automatically from your email
5. Donors can post surplus food and get instant AI urgency and safety analysis
6. NGOs browse the live donation feed, accept AI-matched donations, and coordinate pickup
7. Customers browse the marketplace, buy discounted food, and track orders
8. Delivery partners see the available jobs queue and update status at each stage
9. Everyone can chat with connected parties in real time from any dashboard
10. Admins view platform-wide analytics, user management, and AI impact summaries

---

## 🌍 Roles and Workflows

### DONOR (Restaurant / Hotel / Canteen)

The donor runs a food business and posts surplus after service. They choose between free donation for NGOs or discounted sale for customers. The AI immediately assesses urgency and safety. The AI Cook Planner helps them estimate how much to cook before service to minimize surplus.

Workflow: Post food → AI analysis → NGO or customer selects → Delivery partner assigned → Food delivered → Impact recorded

### RECEIVER (NGO / Food Bank / Community Kitchen)

The receiver distributes free donated food to people in need. They browse the live feed, review AI-recommended matches, and accept with one click. A delivery record is created automatically, and a partner is assigned shortly after.

Workflow: Browse live feed → Accept AI match → Delivery partner picks up → Food distributed to beneficiaries

### CUSTOMER (Individual Buyer)

The customer buys discounted surplus food from nearby restaurants. They browse the live marketplace, select food with urgency and safety ratings visible, and complete a demo purchase. The order triggers a delivery job automatically.

Workflow: Browse marketplace → Select food → Buy (demo payment) → Delivery assigned → Collect food

### DELIVERY_PARTNER

The delivery partner sees available jobs with pickup and drop details. They accept a job, follow the route map, update status at each stage, and mark as delivered. They can chat with both the donor and the receiver throughout.

Workflow: See available jobs → Accept → Head to pickup → Mark Picked Up → Mark Out for Delivery → Mark Delivered

### ADMIN

The admin monitors all platform activity. They see real-time counts of users, listings, completed rescues, and impact statistics. AI-generated demand insights and historical patterns help identify supply-demand gaps.

---

## 📊 AI-Powered Features in Detail

### Live Urgency and Safety on Every Listing

When a donor posts food, the backend immediately calls the AI engine. Urgency is calculated from food age and deadline using fixed thresholds. Safety is scored from storage type, food type, age, and high-risk keywords. Results are displayed as badges on every listing card across all dashboards.

### Matching Score Breakdown

When a receiver submits a request, the matching agent scores every available listing against six weighted dimensions. The top five candidates are stored in MongoDB and shown to the receiver with a score out of 100 and a natural language explanation from the LLM.

### Cook Planner Estimation

Donors can use the AI Cook Planner before starting service to estimate how many servings to prepare. The agent pulls the donor's own historical transaction data from MongoDB, applies day-of-week and time-slot multipliers, adds a ten percent buffer, and optionally uses the LLM for a practical explanation.

### Impact Dashboard

The admin impact panel reads real MongoDB aggregation results — total servings rescued, completed transactions, deliveries done, estimated kilograms saved, and estimated CO₂ equivalent avoided. The LLM writes a two-sentence summary if available.

### Demand Patterns

The demand agent groups historical requests and donations by area, day, time slot, and food type. It identifies recurring patterns and the LLM explains them in plain language. Results are clearly labeled as HISTORICAL PATTERN — not machine-learning predictions.

---

## 🔄 Real-time Flow

When a customer buys food from the marketplace:

1. `POST /api/orders` creates a Match and Transaction in MongoDB
2. A Delivery record with status ASSIGNED is created immediately
3. `order:placed` is emitted to all connected clients via Socket.IO
4. Delivery partner dashboards refresh their available jobs list instantly
5. The live food feed on customer and receiver pages refreshes to reflect updated quantity
6. The donor receives a notification: "Marketplace Sale!"

When a receiver accepts a donation match:

1. `POST /api/requests/matches/:id/accept` updates match status to ACCEPTED
2. Food listing status changes to MATCHED
3. A Delivery record with status ASSIGNED is created
4. `order:placed` is emitted so delivery partner dashboards refresh
5. The donor receives a notification: "Your food was accepted!"

When a delivery partner marks food as delivered:

1. `POST /api/delivery/:id/status` with status DELIVERED
2. Food listing status changes to COMPLETED
3. Transaction status changes to COMPLETED
4. Match status changes to COMPLETED
5. Receiver or customer receives a notification: "Food Delivered!"
6. `delivery:statusUpdate` is emitted to all clients

---

## 🧪 Development Notes

This project is a functional hackathon MVP and experimentation platform. It combines a practical web application with real-time socket coordination, embedded-ready APIs, and local AI support, making it suitable for:

- food waste reduction research and prototypes
- IoT and smart kitchen integration experiments
- AI-agent and LLM reasoning demonstrations
- real-time web application architecture study
- hackathon and final-year project demonstrations
- smart-home and food management system foundations

---

## ⚠️ Security Considerations

This application is a hackathon prototype and should be hardened before production deployment.

Current state includes:

- JWT authentication with 7-day expiry
- bcryptjs password hashing
- role-based authorization middleware on every route
- email uniqueness enforced at both application and MongoDB index level

For a production deployment, recommended upgrades include:

- environment-based secrets with rotation
- HTTPS and TLS
- CSRF protection
- rate limiting on auth and AI routes
- input sanitization and parameterized query review
- stronger JWT secret management
- refresh token rotation

---

## 💡 Future Enhancements

The project has a strong foundation with many meaningful upgrade paths:

- barcode and QR scanning for item entry
- mobile app version with push notifications
- cloud deployment with MongoDB Atlas and Redis pub/sub
- production payment gateway integration
- GPS tracking for delivery partners
- recommendation engine for personalized recipe suggestions
- grocery restocking and consumption forecasting
- multi-language support
- voice assistant integration for kitchen queries
- PostgreSQL migration for larger deployments
- LangGraph supervisor agent wiring for true multi-agent orchestration
- RAG with Chroma or FAISS for knowledge-based food safety queries
- full WCAG accessibility audit

---

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push and open a pull request

Please follow existing code conventions and keep the rule-based fallback working for every AI feature.

---

## 📜 License

This project is intended for educational, research, and prototype use. If you plan to distribute it publicly or use it commercially, consider adding a formal license file and reviewing the requirements for sharing AI model integrations and third-party dependencies.

---

## 👨‍💻 Author

**Developed as part of a hackathon project**

- Full-stack: React, Node.js, Express, MongoDB
- AI: Python, FastAPI, LangChain, Ollama, Llama 3.2
- Real-time: Socket.IO
- Maps: Leaflet / OpenStreetMap

---

## ⭐ Project Summary

FoodRescue AI is a practical and socially impactful food rescue platform that combines:

- live surplus food listing and discovery
- AI-powered urgency, safety, and matching analysis
- real-time chat between all parties
- delivery coordination with live map tracking
- admin analytics with genuine impact data
- a public-facing homepage with customer-first perspective

It is a strong example of an intelligent food redistribution system that blends web development, real-time communication, and local AI reasoning into one cohesive and deployable project.

---

<p align="center">

## 🍱 FoodRescue AI — Zero Waste, Maximum Impact

**Built with React, Node.js, Python, Llama, Socket.IO, and Leaflet**

</p>
