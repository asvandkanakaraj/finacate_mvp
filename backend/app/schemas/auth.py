from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class InstitutionMembership(BaseModel):
    institution_id: str
    institution_name: str
    role: str
    member_code: str | None
    program: str | None
    semester: str | None
    academic_year: str | None


class AuthenticatedUser(BaseModel):
    id: UUID
    email: EmailStr
    display_name: str
    selected_market_scenario: str
    memberships: list[InstitutionMembership]


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: AuthenticatedUser
