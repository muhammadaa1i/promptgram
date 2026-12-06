"""Fake use-case steps that record their names, for order tests."""

from collections.abc import Callable

from app.core.errors import NotFoundError

Calls = list[str]


def step(
    calls: Calls, name: str, result: object = None
) -> Callable[..., object]:
    def run(*_: object, **__: object) -> object:
        calls.append(name)
        return result

    return run


def failing(calls: Calls, name: str) -> Callable[..., None]:
    def run(*_: object, **__: object) -> None:
        calls.append(name)
        raise NotFoundError("stop")

    return run
