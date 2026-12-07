"""Apply LOG_LEVEL to the app's loggers."""

import logging

from flask import Flask


def set_log_level(app: Flask, level: str) -> None:
    logging.getLogger().setLevel(level)
    app.logger.setLevel(level)
