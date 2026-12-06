# -*- coding: utf-8 -*-
"""Smoke-test the three AI models the server depends on.

A model name can appear in the models list and still never answer: gemini-3.5-flash
did exactly that on 3 Dec 2026, and every summary request hung until the function
timed out. Run this before a deploy that touches AI configuration.

    python scripts/check_ai_models.py           # chat + embedding
    python scripts/check_ai_models.py --image   # also one image (costs a call)
"""
import argparse
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = os.path.join(ROOT, "server", ".env")
API = "https://generativelanguage.googleapis.com/v1beta"
COMPAT = API + "/openai/chat/completions"


def read_config():
    text = io.open(ENV, encoding="utf-8").read()
    values = dict(re.findall(r"^([A-Z0-9_]+)\s*=\s*(.*)$", text, re.M))

    def get(name, default):
        raw = values.get(name, "").strip().strip('"').strip("'")
        return raw or default

    key = get("GEMINI_API_KEY", "") or get("GOOGLE_API_KEY", "") or get("AI_API_KEY", "")
    return key, get("AI_CHAT_MODEL", "gemini-3-flash-preview"), get(
        "AI_EMBED_MODEL", "gemini-embedding-001"
    ), get("AI_IMAGE_MODEL", "gemini-3.1-flash-image")


def request(url, payload, headers, timeout):
    body = json.dumps(payload).encode()
    req = urllib.request.Request(url, data=body, headers=headers)
    start = time.time()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return True, round(time.time() - start, 1), json.load(res)
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:160]
        return False, round(time.time() - start, 1), f"HTTP {exc.code}: {detail}"
    except Exception as exc:
        return False, round(time.time() - start, 1), f"{type(exc).__name__}: {str(exc)[:120]}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", action="store_true", help="also generate one image")
    args = parser.parse_args()

    key, chat, embed, image = read_config()
    if not key:
        print("FAIL no Gemini key in server/.env")
        return 1

    failures = 0

    ok, secs, data = request(
        COMPAT,
        {"model": chat, "messages": [{"role": "user", "content": "Reply with OK"}], "max_tokens": 8},
        {"Authorization": "Bearer " + key, "Content-Type": "application/json"},
        30,
    )
    if ok:
        print(f"PASS chat      {chat:26} {secs}s")
    else:
        failures += 1
        print(f"FAIL chat      {chat:26} {secs}s | {str(data)[:160]}")

    ok, secs, data = request(
        f"{API}/models/{embed}:embedContent?key={key}",
        {"model": "models/" + embed, "content": {"parts": [{"text": "smoke test"}]}},
        {"Content-Type": "application/json"},
        30,
    )
    size = len(data.get("embedding", {}).get("values", [])) if ok else 0
    if ok and size:
        print(f"PASS embedding {embed:26} {secs}s | {size} dims")
    else:
        failures += 1
        print(f"FAIL embedding {embed:26} {secs}s | {str(data)[:160]}")

    if args.image:
        ok, secs, data = request(
            f"{API}/models/{image}:generateContent?key={key}",
            {
                "contents": [{"parts": [{"text": "a small blue dot on white"}]}],
                "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]},
            },
            {"Content-Type": "application/json"},
            90,
        )
        if ok:
            parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            has_image = any(p.get("inlineData", {}).get("data") for p in parts)
            if has_image:
                print(f"PASS image     {image:26} {secs}s")
            else:
                failures += 1
                print(f"FAIL image     {image:26} {secs}s | no inline image in the answer")
        else:
            failures += 1
            print(f"FAIL image     {image:26} {secs}s | {str(data)[:160]}")

    print("RESULT:", "PASS" if failures == 0 else f"FAIL ({failures})")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
