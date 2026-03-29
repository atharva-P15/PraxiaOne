"""Registration, login (JWT), password hashing."""

from datetime import datetime, timedelta, timezone
from typing import Annotated

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from jose import jwt
from passlib.context import CryptContext
from pymongo.database import Database

from database import get_db, get_settings
from deps import get_current_user_id, user_doc
from models import TokenResponse, UserLogin, UserPublic, UserRegister

router = APIRouter(prefix="/auth", tags=["auth"])

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(subject: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=get_settings().jwt_exp_hours)
    return jwt.encode(
        {"sub": subject, "exp": expire},
        get_settings().jwt_secret,
        algorithm=get_settings().jwt_algorithm,
    )


@router.post("/register", response_model=UserPublic)
def register(body: UserRegister, db: Annotated[Database, Depends(get_db)]):
    if db.users.find_one({"email": body.email.lower()}):
        raise HTTPException(status_code=400, detail="Email already registered")
    doc = {
        "name": body.name.strip(),
        "email": body.email.lower().strip(),
        "password_hash": hash_password(body.password),
        "age": body.age,
        "gender": body.gender.strip(),
        "created_at": datetime.now(timezone.utc),
    }
    res = db.users.insert_one(doc)
    return UserPublic(
        id=str(res.inserted_id),
        name=doc["name"],
        email=doc["email"],
        age=doc["age"],
        gender=doc["gender"],
        created_at=doc["created_at"],
    )


@router.post("/login", response_model=TokenResponse)
def login(
    db: Annotated[Database, Depends(get_db)],
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
):
    """OAuth2 password form: username = email, password = password."""
    user = db.users.find_one({"email": form.username.lower().strip()})
    if not user or not verify_password(form.password, user["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = create_access_token(str(user["_id"]))
    return TokenResponse(access_token=token)


@router.post("/login-json", response_model=TokenResponse)
def login_json(body: UserLogin, db: Annotated[Database, Depends(get_db)]):
    """JSON login for SPA clients."""
    user = db.users.find_one({"email": body.email.lower().strip()})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = create_access_token(str(user["_id"]))
    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserPublic)
def me(
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    u = user_doc(db, uid)
    return UserPublic(
        id=str(u["_id"]),
        name=u["name"],
        email=u["email"],
        age=u["age"],
        gender=u["gender"],
        created_at=u.get("created_at"),
    )


@router.post("/logout")
def logout():
    """JWT is stateless; client discards token."""
    return {"detail": "Logged out. Discard token on client."}
