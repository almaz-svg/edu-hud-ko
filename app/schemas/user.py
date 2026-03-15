from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class UserBase(BaseModel):
    email: EmailStr
    full_name: str | None = None


class UserCreate(UserBase):
    password: str


class UserResponse(UserBase):
    id: int
    role: str

    class Config:
        from_attributes = True


class UserAdminCreate(UserBase):
    password: str = Field(..., min_length=8)
    role: str = Field('user', pattern='^(user|admin|super_admin)$')


class UserAdminUpdate(BaseModel):
    email: EmailStr | None = None
    full_name: str | None = None
    password: str | None = Field(None, min_length=8)
    role: str | None = Field(None, pattern='^(user|admin|super_admin)$')


class UserAdminListResponse(UserResponse):
    pass


class Token(BaseModel):
    access_token: str
    token_type: str
    user: Optional[UserResponse] = None
