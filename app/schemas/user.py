from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from datetime import date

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

class UserUpdate(BaseModel):
    full_name: str | None = None
    phone_number: str | None = Field(None, description="Номер телефона в международном формате")
    avatar_url: str | None = None
    bio: str | None = None
    city: str | None = None
    birth_date: date | None = None
    preferences_json: dict | None = None

class UserResponse(UserBase):
    id: int
    role: str
    phone_number: str | None = None
    avatar_url: str | None = None
    bio: str | None = None
    city: str | None = None
    birth_date: date | None = None
    preferences_json: dict | None = None

    class Config:
        from_attributes = True
