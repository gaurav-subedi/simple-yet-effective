from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from core.database import engine
from sqlalchemy import text
from routes.auth import router as auth_router
from routes.conversations import router as conversation_router
from routes.users import router as users_router
from ws.chat import router as websocket_router
from ws.notifications import router as notifications_router
from core.database import Base

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(conversation_router)
app.include_router(users_router)
app.include_router(notifications_router)
app.include_router(websocket_router)
Base.metadata.create_all(bind=engine)

@app.get("/")
async def root():
    return {"message" : "Hello World!"}

@app.get("/test-db")
async def test_db():
    with engine.connect() as connection:
        connection.execute(text("Select 1"))
    return {"message": "Database connected successfully"}
