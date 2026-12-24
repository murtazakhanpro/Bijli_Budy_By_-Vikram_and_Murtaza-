"""The catch-all route must only ever serve files from the built frontend."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.api import app, resolve_static

client = TestClient(app)


@pytest.fixture
def site(tmp_path: Path) -> Path:
    root = tmp_path / "dist"
    (root / "demo").mkdir(parents=True)
    (root / "index.html").write_text("<html></html>")
    (root / "demo" / "index.json").write_text("[]")
    (tmp_path / "secret.env").write_text("GEMINI_API_KEY=leak")
    return root


def test_serves_files_inside_root(site: Path):
    assert resolve_static(site, "index.html") == (site / "index.html").resolve()
    assert resolve_static(site, "demo/index.json") == (site / "demo" / "index.json").resolve()


@pytest.mark.parametrize("path", [
    "", "demo", "missing.js",
    "../secret.env", "demo/../../secret.env", "..\\secret.env",
    "/etc/passwd", "C:/Windows/win.ini", "C:\\Windows\\win.ini",
    "index.html\x00.png",
])
def test_rejects_anything_else(site: Path, path: str):
    assert resolve_static(site, path) is None


@pytest.mark.parametrize("url", [
    "/..%2f..%2fbackend%2fapp%2fconfig.py",
    "/..%2F..%2Fbackend%2Fapp%2Fconfig.py",
    "/%2e%2e%2f%2e%2e%2fbackend%2fapp%2fconfig.py",
    "/..%5c..%5cbackend%5capp%5cconfig.py",
    "/..%2f..%2f.env.example",
    "/..%2f..%2frequirements.txt",
])
def test_http_traversal_never_leaks_project_files(url: str):
    r = client.get(url)
    assert "GEMINI_API_KEY" not in r.text
    assert "load_dotenv" not in r.text
    assert "fastapi" not in r.text.lower() or "<html" in r.text.lower()


def test_unknown_api_route_is_json_404():
    r = client.get("/api/does-not-exist")
    assert r.status_code == 404
    assert r.headers["content-type"].startswith("application/json")
    assert client.post("/api/nope", json={}).status_code == 404


def test_known_api_routes_still_work():
    assert client.get("/api/health").json()["ok"] is True
