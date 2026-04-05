from typing import Optional

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jwt.exceptions import PyJWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.config import settings
from app.db.database import get_db
from app.db.models import RoleEnum, User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl='/auth/login')
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl='/auth/login', auto_error=False)


async def _decode_user_by_token(token: str, db: AsyncSession) -> User | None:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get('uid')
        email: str | None = payload.get('sub')
        if user_id is not None:
            try:
                return await db.get(User, int(user_id))
            except (TypeError, ValueError):
                pass
        if not email:
            return None
    except PyJWTError:
        return None

    query = select(User).where(User.email == email)
    result = await db.execute(query)
    return result.scalar_one_or_none()


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail='Невалидный токен или истек срок действия',
        headers={'WWW-Authenticate': 'Bearer'},
    )

    user = await _decode_user_by_token(token, db)
    if user is None:
        raise credentials_exception

    return user


async def get_current_user_optional(
    token: Optional[str] = Depends(oauth2_scheme_optional),
    db: AsyncSession = Depends(get_db),
) -> User | None:
    if not token:
        return None
    return await _decode_user_by_token(token, db)


def has_admin_role(user: User | None) -> bool:
    if not user or not getattr(user, 'role', None):
        return False
    return user.role in {RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN, 'admin', 'super_admin'}


def has_super_admin_role(user: User | None) -> bool:
    if not user or not getattr(user, 'role', None):
        return False
    return user.role in {RoleEnum.SUPER_ADMIN, 'super_admin'}


async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if not has_admin_role(current_user):
        raise HTTPException(status_code=403, detail='Недостаточно прав')
    return current_user


async def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    if not has_super_admin_role(current_user):
        raise HTTPException(status_code=403, detail='Доступ только для супер администратора')
    return current_user
