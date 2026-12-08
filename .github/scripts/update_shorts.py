#!/usr/bin/env python3
"""Fetch the newest Kal Crush YouTube Shorts and write assets/shorts.json.

Runs in GitHub Actions (see .github/workflows/shorts.yml). Uses YouTube's
public RSS feed for the channel's Shorts playlist, so no API key is needed.
"""
import html, json, re, sys, urllib.request
import xml.etree.ElementTree as ET

CHANNEL_ID = "UCPCmdyJC_ksK_rNjZSJxZuA"            # @KalCrush
FEED = "https://www.youtube.com/feeds/videos.xml?playlist_id=UUSH" + CHANNEL_ID[2:]
OUT = "assets/shorts.json"
KEEP = 12
NS = {"a": "http://www.w3.org/2005/Atom",
      "yt": "http://www.youtube.com/xml/schemas/2015",
      "m": "http://search.yahoo.com/mrss/"}
GAMES = [("Timber Escape", r"timber\s*escape"),
         ("Word Glow", r"word\s*glow"),
         ("Block Glow", r"block\s*glow")]


def clean_title(t):
    t = html.unescape(t or "")
    t = re.sub(r"#\w+", "", t)                     # drop hashtags like #shorts
    t = re.sub(r"[\U0001F000-\U0001FAFF\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]", "", t)  # and emoji
    return re.sub(r"\s{2,}", " ", t).strip()


def game_of(*texts):
    blob = " ".join(texts)
    for name, pat in GAMES:
        if re.search(pat, blob, re.I):
            return name
    return "Kal Crush"


def parse(xml_text):
    root = ET.fromstring(xml_text)
    out = []
    for e in root.findall("a:entry", NS):
        vid = e.findtext("yt:videoId", "", NS)
        title = e.findtext("a:title", "", NS)
        desc = e.findtext("m:group/m:description", "", NS)
        if not vid:
            continue
        out.append({"id": vid,
                    "title": clean_title(title),
                    "game": game_of(title, desc),
                    "published": e.findtext("a:published", "", NS)})
    out.sort(key=lambda s: s["published"], reverse=True)
    return out[:KEEP]


def main():
    if len(sys.argv) > 1:                          # local test: pass a saved feed file
        xml_text = open(sys.argv[1], encoding="utf-8").read()
    else:
        req = urllib.request.Request(FEED, headers={"User-Agent": "Mozilla/5.0 (kalcrush.online)"})
        with urllib.request.urlopen(req, timeout=30) as r:
            xml_text = r.read().decode("utf-8")
    shorts = parse(xml_text)
    if not shorts:
        print("Feed had no Shorts; keeping the old file.")
        return
    data = {"channel": "https://www.youtube.com/@KalCrush", "shorts": shorts}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"Wrote {len(shorts)} Shorts, newest: {shorts[0]['id']} {shorts[0]['title']}")


if __name__ == "__main__":
    main()
