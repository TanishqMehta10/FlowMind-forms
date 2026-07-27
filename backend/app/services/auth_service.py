from datetime import datetime, timedelta

from jose import jwt
from sqlalchemy.orm import Session

from app.core.security import verify_password
from app.core.config import settings
from app.models.user import User
from app.schemas.auth import LoginRequest


def authenticate_user(db: Session, login_data: LoginRequest):

    user = db.query(User).filter(User.email == login_data.email).first()

    if not user:
        return None

    if not verify_password(login_data.password, user.password):
        return None

    expire = datetime.utcnow() + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "exp": expire
    }

    token = jwt.encode(
        payload,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }