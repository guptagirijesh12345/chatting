# VelvetChat — AI-Powered Nearby Dating & Live Chatting Platform

Full-stack **Node.js + Express + MongoDB + Socket.IO + React + Tailwind CSS** application organized into two folders:
- `backend/` — Node.js + Express + MongoDB + Socket.IO API & AI Conversation Engine
- `frontend/` — React + Vite + Tailwind CSS Website & Admin Panel

## Features
- **Gender-Based Opposite Discovery**:
  - When a **Girl** logs in -> sees nearby **Boys** profiles & chats with them.
  - When a **Boy** logs in -> sees nearby **Girls** profiles & chats with them.
- **Human-Like Live Chat (Socket.IO)**:
  - Natural Hinglish, Hindi & English conversation engine (works out-of-the-box with built-in smart engine, OR connect OpenAI / Gemini / Groq / OpenRouter from the Admin Panel).
  - Persistent conversation memory in MongoDB (`userFacts`, `topicsDiscussed`, `mood`, `userLanguagePreference`).
  - Realistic reading receipts (`✓✓`), typing indicators, natural typing delays, anti-repetition reply filtering, voice messages, and photo sharing.
- **Automatic Database Setup**:
  - All 6 MongoDB collections (`users`, `aiprofiles`, `matches`, `conversations`, `messages`, `settings`) and indexes are created and seeded automatically when `backend` starts.
- **Full Admin Panel (`/admin`)**:
  - Analytics dashboard, CRUD for AI Boy & AI Girl profiles, User management, Live Chat & AI Memory Inspector, and LLM API Settings.

## Running Locally

1. Ensure MongoDB is running on `mongodb://127.0.0.1:27017` (database `chatting_app` configured in `backend/.env`).
2. Start backend:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
3. Start frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`

## Seeded Demo Accounts
- **Boy Account**: `rahul@demo.com` / `demo123` (sees Girls)
- **Girl Account**: `ananya@demo.com` / `demo123` (sees Boys)
- **Admin Panel**: `admin@velvetchat.com` / `admin123`
