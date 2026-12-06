"""Entry point for gunicorn and `flask run`: `wsgi:app`."""

from app import create_app

app = create_app()
