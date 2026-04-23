from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from typing import List, Optional
import asyncio

from auth import authenticate_user, create_access_token, get_current_user
from ml_service import MLService
from database import (
    get_kpis, get_chart_data, get_transactions,
    get_network_data, get_alerts, generate_realtime_alert,
)

app = FastAPI(title="AML Risk Analytics Platform", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ml = MLService()

# ── WebSocket Manager ─────────────────────────────────────────────────────────
class WsManager:
    def __init__(self):
        self.connections: List[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.connections.append(ws)

    def disconnect(self, ws: WebSocket):
        self.connections = [c for c in self.connections if c is not ws]

    async def broadcast(self, msg: dict):
        dead = []
        for c in self.connections:
            try:
                await c.send_json(msg)
            except Exception:
                dead.append(c)
        for c in dead:
            self.disconnect(c)

ws_manager = WsManager()

# ── Auth ──────────────────────────────────────────────────────────────────────
@app.post("/auth/login")
async def login(form: OAuth2PasswordRequestForm = Depends()):
    user = authenticate_user(form.username, form.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token = create_access_token({"sub": user["username"], "role": user["role"]})
    return {"access_token": token, "token_type": "bearer",
            "role": user["role"], "username": user["username"], "name": user["name"]}

# ── Dashboard ─────────────────────────────────────────────────────────────────
@app.get("/dashboard/kpis")
async def dashboard_kpis(u=Depends(get_current_user)):
    return get_kpis()

@app.get("/dashboard/charts")
async def dashboard_charts(u=Depends(get_current_user)):
    return get_chart_data()

# ── Transactions ──────────────────────────────────────────────────────────────
@app.get("/transactions")
async def transactions(page: int = 1, limit: int = 50,
                       risk_level: Optional[str] = None, u=Depends(get_current_user)):
    return get_transactions(page, limit, risk_level)

# ── Network ───────────────────────────────────────────────────────────────────
@app.get("/network-graph")
async def network_graph(u=Depends(get_current_user)):
    return get_network_data()

# ── ML Endpoints ──────────────────────────────────────────────────────────────
@app.post("/predict")
async def predict(txn: dict, u=Depends(get_current_user)):
    return ml.predict(txn)

@app.get("/shap/{txn_id}")
async def shap_explain(txn_id: str, u=Depends(get_current_user)):
    return ml.get_shap_explanation(txn_id)

# ── Alerts ────────────────────────────────────────────────────────────────────
@app.get("/alerts")
async def alerts(u=Depends(get_current_user)):
    return get_alerts()

# ── WebSocket Stream ──────────────────────────────────────────────────────────
@app.websocket("/ws/stream")
async def ws_stream(ws: WebSocket):
    await ws_manager.connect(ws)
    try:
        while True:
            await asyncio.sleep(4)
            await ws_manager.broadcast(generate_realtime_alert())
    except WebSocketDisconnect:
        ws_manager.disconnect(ws)

@app.get("/")
async def root():
    return {"status": "AML Risk Analytics Platform v2.0 — Operational"}