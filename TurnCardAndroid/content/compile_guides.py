"""Compile the signed source into the APK's small index and on-demand assets."""

import base64
import hashlib
import json
import re
from pathlib import Path

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding

TRUSTED_KEY_SHA256 = "f20b3e28f776d9fba1cf4128937059c008de96d8413bf338c17271b14c18513c"
SUMMARY = {"id", "name", "edition", "type", "counts", "art", "searchAliases", "expansion", "credit"}
URLS = ("source", "photoSource", "faq", "forum", "variantSource")
STATS = ("minMinutes", "maxMinutes", "weight", "score", "asOf", "tags")


def read_verified(signed_path, key_path):
    key = key_path.read_bytes()
    if hashlib.sha256(key).hexdigest() != TRUSTED_KEY_SHA256:
        raise ValueError("Unexpected guide verification key")
    signed = json.loads(signed_path.read_bytes())
    if signed.get("format") != "turncard-v1":
        raise ValueError("Unexpected guide format")
    payload = base64.b64decode(signed["payload"], validate=True)
    signature = base64.b64decode(signed["signature"], validate=True)
    serialization.load_der_public_key(key).verify(
        signature, payload, padding.PKCS1v15(), hashes.SHA256()
    )
    return json.loads(payload)


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf8")


def compile_guides(out):
    data = read_verified(Path("content/bundled.turncard"), out / "content-key.der")
    wording = json.loads((out / "guide-text.json").read_bytes())["games"]
    images = out / "media"
    guides = out / "rules"
    images.mkdir()
    guides.mkdir()
    sources = set()
    index = []
    seen = set()
    overrides = {p.stem for p in (out / "covers").glob("*.webp")}
    covered = {r.get("guide") for r in data["collection"] if r["id"] in overrides}

    def extract(obj, prop):
        raw = obj.pop(prop)
        if not raw.startswith("data:image/webp;base64,"):
            raise ValueError("Unexpected image type")
        body = base64.b64decode(raw.split(",", 1)[1], validate=True)
        if body[:4] != b"RIFF" or body[8:12] != b"WEBP":
            raise ValueError("Malformed guide image")
        file = images / (hashlib.sha256(body).hexdigest()[:24] + ".webp")
        file.write_bytes(body)
        obj[prop] = "/media/" + file.name

    for game in data["games"]:
        gid = game["id"]
        if not re.fullmatch("[a-z0-9-]{1,100}", gid) or gid in seen:
            raise ValueError("Invalid or duplicate guide ID")
        seen.add(gid)
        sources.update(game[k] for k in URLS if game.get(k))
        if gid in covered:
            game.pop("art", None)
        elif "art" in game:
            extract(game, "art")
        for visual in game.get("visuals", {}).values():
            for frame in visual["images"]:
                extract(frame, "src")
        index.append({k: v for k, v in game.items() if k in SUMMARY})
        write_json(guides / (gid + ".json"), {"game": game, "text": wording.get(gid)})
    for row in data["collection"]:
        if row["id"] in overrides:
            row.pop("art", None)
        elif "art" in row:
            extract(row, "art")
    data.update(games=index, split=True)
    for gid, stats in data["bggStats"].items():
        data["bggStats"][gid] = {k: stats[k] for k in STATS if k in stats}
    write_json(out / "guides.json", data)
    write_json(out / "edition.json", {"version": data["version"], "sources": sorted(sources)})
    print("Verified edition", data["version"], "with", len(index), "guides")
