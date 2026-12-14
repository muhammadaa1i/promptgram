"""HTTP layer: blueprints, guards and the error handler."""

from flask import Flask

from app.attachments.media_routes import media_bp
from app.attachments.routes import attachments_bp
from app.auth.routes import auth_bp
from app.bookmarks.routes import bookmarks_bp
from app.comments.routes import comments_bp
from app.core.error_handlers import register_error_handlers
from app.health.routes import health_bp
from app.http.bookmarks.routes import me_bp
from app.http.follows.routes import follows_bp
from app.http.posts.routes import posts_bp
from app.likes.routes import likes_bp
from app.users.routes import users_bp


def register_api(app: Flask) -> None:
    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(posts_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(attachments_bp)
    app.register_blueprint(media_bp)
    app.register_blueprint(likes_bp)
    app.register_blueprint(comments_bp)
    app.register_blueprint(follows_bp)
    app.register_blueprint(bookmarks_bp)
    app.register_blueprint(me_bp)
    register_error_handlers(app)
