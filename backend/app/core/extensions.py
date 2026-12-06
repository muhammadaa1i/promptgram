"""Shared extension objects, bound to the app in create_app()."""

from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy

from app.core.models import Base

db = SQLAlchemy(model_class=Base)
migrate = Migrate()
