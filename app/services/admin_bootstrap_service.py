from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
# Важно: не забудь импортировать verify_password
from app.core.security import get_password_hash, verify_password 
from app.db.models import RoleEnum, User


async def bootstrap_super_admin(db: AsyncSession) -> dict[str, str | bool]:
    email = (settings.SUPER_ADMIN_EMAIL or '').strip().lower()
    password = settings.SUPER_ADMIN_PASSWORD or ''
    full_name = (settings.SUPER_ADMIN_FULL_NAME or 'Platform Super Admin').strip() or 'Platform Super Admin'

    if not email or not password:
        return {
            'enabled': False,
            'status': 'skipped',
            'email': email,
            'message': 'SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD is not configured',
        }

    result = await db.execute(select(User).where(func.lower(User.email) == email))
    user = result.scalar_one_or_none()

    if user is None:
        user = User(
            email=email,
            full_name=full_name,
            password_hash=get_password_hash(password),
            role=RoleEnum.SUPER_ADMIN,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        return {
            'enabled': True,
            'status': 'created',
            'email': email,
            'message': 'Super admin account created from environment variables',
        }

    # --- ОПТИМИЗАЦИЯ СТАРТА СЕРВЕРА ---
    # Проверяем, нужно ли вообще делать UPDATE
    needs_update = False

    if user.full_name != full_name:
        user.full_name = full_name
        needs_update = True
        
    if user.role != RoleEnum.SUPER_ADMIN:
        user.role = RoleEnum.SUPER_ADMIN
        needs_update = True

    # Сверяем пароль. Если он совпадает с хэшем в базе, мы пропускаем тяжелый процесс хэширования
    if not verify_password(password, user.password_hash):
        user.password_hash = get_password_hash(password)
        needs_update = True

    if needs_update:
        await db.commit()
        return {
            'enabled': True,
            'status': 'updated',
            'email': email,
            'message': 'Super admin account synchronized from environment variables',
        }

    # Если ничего не поменялось, просто идем дальше, экономя время
    return {
        'enabled': True,
        'status': 'unchanged',
        'email': email,
        'message': 'Super admin account is already up-to-date',
    }