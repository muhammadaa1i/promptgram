"""Tables as SQLAlchemy classes. Every model subclasses Base."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Declarative base shared by all models."""
