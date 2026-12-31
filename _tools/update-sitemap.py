#!/usr/bin/env python3
"""Regenerate sitemap.xml from the filesystem.

Preserves every existing sitemap entry (URL, lastmod, changefreq, priority)
and adds any missing episode page (episodes/*/index.html, except template)
and newsletter issue (newsletter/*/index.html, except template). New entries
take lastmod from the page's first <time datetime="YYYY-MM-DD"> when present,
else today. Existing entries are never removed or reordered, so running this
twice produces no diff the second time (idempotent).

Run after building any new episode or newsletter page:
    python3 _tools/update-sitemap.py
"""
import os
import re
import sys
from datetime import date

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://storiesandstrategies.ca"
SITEMAP = os.path.join(SITE, "sitemap.xml")
SKIP = {"template"}


def page_date(path):
    try:
        with open(path, encoding="utf-8", errors="ignore") as f:
            m = re.search(r'datetime="(\d{4}-\d{2}-\d{2})"', f.read())
        return m.group(1) if m else date.today().isoformat()
    except OSError:
        return date.today().isoformat()


def discover():
    """Yield (url, lastmod) for every episode and newsletter page on disk."""
    found = []
    for section in ("episodes", "newsletter"):
        root = os.path.join(SITE, section)
        if not os.path.isdir(root):
            continue
        for name in sorted(os.listdir(root)):
            if name in SKIP:
                continue
            index = os.path.join(root, name, "index.html")
            if os.path.isfile(index):
                found.append((f"{BASE}/{section}/{name}/", page_date(index)))
    return found


def main():
    with open(SITEMAP, encoding="utf-8") as f:
        xml = f.read()
    existing = set(re.findall(r"<loc>([^<]+)</loc>", xml))
    additions = [(u, d) for u, d in discover() if u not in existing]
    if not additions:
        print(f"sitemap already lists all {len(existing)} urls, no change")
        return 0
    if "</urlset>" not in xml:
        print("sitemap.xml has no </urlset>, refusing to write", file=sys.stderr)
        return 1
    for url, lastmod in additions:
        block = (
            "  <url>\n"
            f"    <loc>{url}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            "    <changefreq>monthly</changefreq>\n"
            "    <priority>0.8</priority>\n"
            "  </url>\n"
        )
        # Insert after the last existing entry of the same section
        # (/episodes/ or /newsletter/) so sections stay grouped.
        section = url[len(BASE):].split("/")[1]
        anchors = [m.end() for m in re.finditer(
            r"<loc>" + re.escape(BASE) + "/" + section + r"/[^<]*</loc>.*?</url>\n",
            xml, re.S)]
        if anchors:
            xml = xml[:anchors[-1]] + block + xml[anchors[-1]:]
        else:
            xml = xml.replace("</urlset>", block + "</urlset>")
    with open(SITEMAP, "w", encoding="utf-8") as f:
        f.write(xml)
    for url, _ in additions:
        print(f"added {url}")
    print(f"sitemap now lists {len(existing) + len(additions)} urls")
    return 0


if __name__ == "__main__":
    sys.exit(main())
