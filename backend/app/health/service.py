"""Checks that the database answers."""

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.extensions import db


def database_ok() -> bool:
    """Run `SELECT 1`; False (after a rollback) when it fails."""
    try:
        db.session.execute(text("SELECT 1"))
    except SQLAlchemyError:
        db.session.rollback()
        return False
    return True
