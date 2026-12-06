import pytest
from sqlalchemy.exc import IntegrityError

from app.services.users import _conflict_field


class _Diag:
    constraint_name = "fk_something_else"


class _DriverError(Exception):
    diag = _Diag()


def test_other_integrity_errors_are_not_turned_into_409() -> None:
    err = IntegrityError("INSERT", {}, _DriverError())
    with pytest.raises(IntegrityError):
        _conflict_field(err)
