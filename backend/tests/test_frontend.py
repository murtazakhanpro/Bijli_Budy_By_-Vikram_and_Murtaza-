"""Check both committed Vite entry points before serving or deploying them."""

from html.parser import HTMLParser
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]


class EntryParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.roots = 0
        self.scripts = []
        self.styles = []

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if fields.get("id") == "root":
            self.roots += 1
        if tag == "script" and fields.get("type") == "module":
            self.scripts.append(fields["src"])
        if tag == "link" and fields.get("rel") == "stylesheet":
            self.styles.append(fields["href"])


@pytest.mark.parametrize("folder", ["frontend/dist", "docs"])
def test_frontend_entry_point(folder):
    directory = ROOT / folder
    html = (directory / "index.html").read_text(encoding="utf-8")
    assert "<<<<<<<" not in html and ">>>>>>>" not in html
    page = EntryParser()
    page.feed(html)
    assert page.roots == len(page.scripts) == 1
    assert page.styles
    for url in page.scripts + page.styles:
        assert "/assets/" in url
        assert (directory / "assets" / url.split("/assets/", 1)[1]).is_file()
