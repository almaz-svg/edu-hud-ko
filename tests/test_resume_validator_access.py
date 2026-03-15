from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.routers.resume_validator import require_session_owner


def test_require_session_owner_returns_owned_session():
    user = SimpleNamespace(id=7)
    session = SimpleNamespace(id=10, user_id=7)

    assert require_session_owner(session, user) is session


def test_require_session_owner_blocks_foreign_session():
    user = SimpleNamespace(id=7)
    session = SimpleNamespace(id=10, user_id=8)

    with pytest.raises(HTTPException) as exc_info:
        require_session_owner(session, user)

    assert exc_info.value.status_code == 403


def test_require_session_owner_blocks_anonymous_session():
    user = SimpleNamespace(id=7)
    session = SimpleNamespace(id=10, user_id=None)

    with pytest.raises(HTTPException) as exc_info:
        require_session_owner(session, user)

    assert exc_info.value.status_code == 403
