"""Checks that the database answers."""

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.errors import DatabaseUnavailableError
from app.core.extensions import db


def check_database() -> None:
    """Run `SELECT 1`; raise DatabaseUnavailableError when it fails."""
    try:
        db.session.execute(text("SELECT 1"))
    except SQLAlchemyError as err:
        db.session.rollback()
        raise DatabaseUnavailableError("Database is not reachable") from err
