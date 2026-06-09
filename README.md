# Realtime Chat

A full-stack real-time chat application with WebSocket-based messaging, typing indicators, read receipts, and online presence — built with FastAPI and React, deployed on Render and Vercel.

**Live:** https://realtime-chat-five-eta.vercel.app

---

## Features

- **Real-time messaging** over WebSockets
- **Direct messages**, group conversations, and self-chat
- **Typing indicators** — see when someone is typing
- **Read receipts** — "Seen" when all participants have read your message
- **Online presence** — green dot for connected users, updates instantly
- **Unread notifications** — conversations with new messages appear bold in the sidebar
- **Message history** with scroll-up pagination (cursor-based)
- **JWT authentication** with silent refresh token rotation — sessions persist across tab closes and token expiry
- **User search** and conversation creation

---

## Tech Stack

### Backend

- **FastAPI** — API framework
- **PostgreSQL** — database (SQLAlchemy ORM)
- **WebSockets** — real-time messaging and presence
- **JWT** — authentication (access tokens 30 min, refresh tokens 7 days)
- **bcrypt / passlib** — password hashing
- **Pydantic v2** — request/response validation
- **Docker** — containerization

### Frontend

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** — styling
- **Zustand** — global state management
- **Axios** — HTTP client with 401 refresh interceptor
- **React Router v7** — client-side routing

### Infrastructure

- **Render** — backend hosting (WebSocket support)
- **Vercel** — frontend hosting (auto-deploys on push to main)
- **Supabase** — managed PostgreSQL
- **Docker Compose** — local development

---

## Running Locally

**Prerequisites:** Docker Desktop

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- API docs: http://localhost:8000/docs

Source files are volume-mounted — changes reload automatically without rebuilding.

### Without Docker

**Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

**Environment variables** (`backend/.env`):

```
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/realtime-chat
SECRET_KEY=<random secret>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

---
