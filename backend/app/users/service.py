from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import User


class UserService:
    async def search(self, q: str, db: AsyncSession, limit: int = 10) -> list[User]:
        pattern = f"%{q.lower()}%"
        stmt = (
            select(User)
            .where(or_(User.email.ilike(pattern), User.full_name.ilike(pattern)))
            .limit(limit)
        )
        return list((await db.scalars(stmt)).all())


user_service = UserService()
