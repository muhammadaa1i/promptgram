"""Import rule of ADR 0042: core imports no feature, features form a
DAG, only app/routes.py imports the HTTP layer, and no module of app/
imports itself back through a cycle."""

import ast
from pathlib import Path

APP = Path(__file__).resolve().parents[2] / "app"


def _module(path: Path) -> str:
    parts = path.relative_to(APP.parent).with_suffix("").parts
    return ".".join(parts[:-1] if parts[-1] == "__init__" else parts)


def _imports(path: Path) -> set[str]:
    tree = ast.parse(path.read_text(encoding="utf-8"))
    found: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom) and node.module:
            found.add(node.module)
            found.update(f"{node.module}.{a.name}" for a in node.names)
        elif isinstance(node, ast.Import):
            found.update(a.name for a in node.names)
    return {name for name in found if name.startswith("app.")}


def _graph() -> dict[str, set[str]]:
    files = {_module(p): p for p in APP.rglob("*.py")}
    return {
        name: {dep for dep in _imports(path) if dep in files}
        for name, path in files.items()
    }


def _cycle(graph: dict[str, set[str]]) -> list[str]:
    done: set[str] = set()

    def visit(name: str, path: list[str]) -> list[str]:
        if name in path:
            return [*path[path.index(name) :], name]
        if name in done:
            return []
        for dep in sorted(graph[name]):
            found = visit(dep, [*path, name])
            if found:
                return found
        done.add(name)
        return []

    for name in sorted(graph):
        found = visit(name, [])
        if found:
            return found
    return []


def _package(module: str) -> str | None:
    """app.posts.models -> posts; app and app.routes are the root."""
    parts = module.split(".")
    if len(parts) < 3 and module != "app.core":
        return None
    return parts[1]


def _packages(graph: dict[str, set[str]]) -> dict[str, set[str]]:
    found: dict[str, set[str]] = {}
    for name, deps in graph.items():
        package = _package(name)
        if package is None:
            continue
        found.setdefault(package, set())
        found[package].update(
            dep_package
            for dep in deps
            if (dep_package := _package(dep)) not in (None, package)
        )
    return found


def test_core_imports_no_feature() -> None:
    bad = [
        f"{name} -> {dep}"
        for name, deps in _graph().items()
        if name.startswith("app.core")
        for dep in deps
        if not dep.startswith("app.core")
    ]
    assert bad == []


def test_no_import_cycle() -> None:
    assert _cycle(_graph()) == []


def test_cycle_finder_sees_a_cycle() -> None:
    graph = {"a": {"b"}, "b": {"c"}, "c": {"a"}}
    assert _cycle(graph) == ["a", "b", "c", "a"]


def test_features_form_a_dag() -> None:
    assert _cycle(_packages(_graph())) == []


def test_only_the_root_imports_the_http_layer() -> None:
    bad = [
        f"{name} -> {dep}"
        for name, deps in _graph().items()
        if _package(name) not in (None, "http")
        for dep in deps
        if _package(dep) == "http"
    ]
    assert bad == []


def test_packages_folds_modules_into_features() -> None:
    graph = {
        "app.routes": {"app.http.posts.routes"},
        "app.http.posts.routes": {"app.posts.models"},
        "app.posts.models": {"app.core.models"},
        "app.posts.service": {"app.posts.models"},
        "app.core": set(),
    }
    assert _packages(graph) == {
        "http": {"posts"},
        "posts": {"core"},
        "core": set(),
    }
