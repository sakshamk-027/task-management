from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.service import auth_service
from app.core.database import get_db
from app.models import User
from app.users.schemas import UserOut
from app.users.service import user_service

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/search", response_model=list[UserOut])
async def search_users(
    q: str = Query(min_length=1, max_length=100),
    _: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[User]:
    return await user_service.search(q, db)
