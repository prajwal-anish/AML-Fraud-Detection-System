# backend/auth.py

from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
import bcrypt

SECRET_KEY = "aml-ultra-secure-key-2024-xK9#mP"
ALGORITHM  = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 8

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# ── Pre-hash passwords at import time ────────────────────────────────────────
def _hash(plain: str) -> bytes:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt())

def _verify(plain: str, hashed: bytes) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed)
    except Exception:
        return False

# ── User store ────────────────────────────────────────────────────────────────
# Passwords are hashed once at startup — no passlib involved
USERS = {
    "admin": {
        "username": "admin",
        "password": _hash("admin123"),
        "role":     "admin",
        "name":     "System Administrator",
    },
    "analyst": {
        "username": "analyst",
        "password": _hash("analyst123"),
        "role":     "analyst",
        "name":     "Risk Analyst",
    },
}

# ── Auth helpers ──────────────────────────────────────────────────────────────
def authenticate_user(username: str, password: str):
    user = USERS.get(username)
    if not user:
        return None
    if not _verify(password, user["password"]):
        return None
    return user


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (
        expires_delta or timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        return {"username": username, "role": payload.get("role")}
    except JWTError:
        raise credentials_exception