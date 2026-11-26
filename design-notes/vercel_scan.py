# -*- coding: utf-8 -*-
"""Print the measurements behind .qa/VERCEL-CHECKLIST.md.

Read-only. Run from anywhere: `python design-notes/vercel_scan.py`.
"""
import io
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERVER = os.path.join(ROOT, "server", "src")
SERVER_PKG = os.path.join(ROOT, "server", "package.json")


def read(path):
    return io.open(path, encoding="utf-8").read()


def server_files():
    out = []
    for base, _dirs, names in os.walk(SERVER):
        for name in names:
            if name.endswith(".ts"):
                path = os.path.join(base, name)
                out.append((os.path.relpath(path, ROOT).replace("\\", "/"), read(path)))
    return out


files = server_files()
print("server TypeScript files:", len(files))

print("\n[V1] largest modules (lines)")
for path, text in sorted(files, key=lambda f: -f[1].count("\n"))[:6]:
    print("  %5d  %s" % (text.count("\n") + 1, path))

print("\n[V10] module-level mutable state")
for path, text in files:
    for line in text.split("\n"):
        if re.match(r"^(let|var)\s", line):
            print("  %s: %s" % (path, line.strip()[:80]))

print("\n[V6] dynamic imports")
for path, text in files:
    for m in re.finditer(r"import\(\s*([^)]*)\)", text):
        arg = m.group(1).strip()
        print("  %s %s %s" % ("literal" if arg.startswith(("'", '"')) else "COMPUTED", path, arg[:50]))

print("\n[V9] filesystem writes")
writes = 0
for path, text in files:
    for m in re.finditer(r"\b(writeFile|writeFileSync|appendFile|mkdir|unlink)\w*\(", text):
        writes += 1
        print("  %s: %s" % (path, m.group(0)))
print("  total:", writes)

print("\n[V16] dependencies declared for the function that are never imported")
import json

meta = json.load(io.open(SERVER_PKG, encoding="utf-8"))
body = "\n".join(text for _path, text in files)
runtime_deps = meta.get("dependencies", {})
unused = [dep for dep in runtime_deps if dep not in body]
for dep in unused:
    print("  unused in src:", dep)
print("  runtime dependencies:", len(runtime_deps), "| unused:", len(unused))
print("  overrides kept on purpose:", list(meta.get("overrides", {}).keys()))

print("\n[S1] mood vocabulary")
def moods(path, pattern):
    text = read(os.path.join(ROOT, path))
    return sorted(set(re.findall(pattern, text)))

server_moods = moods("server/src/modules/notes/note.ts", r"'(joy|trust|anticipation|surprise|fear|sadness|disgust|anger)'")
front_moods = moods("frontend/src/lib/moods.ts", r"value:\s*'(joy|trust|anticipation|surprise|fear|sadness|disgust|anger)'")
print("  server:", len(server_moods), server_moods)
print("  frontend:", len(front_moods), front_moods)
print("  identical sets:", set(server_moods) == set(front_moods))

print("\n[V8] engine declarations")
for path in ("server/package.json", "frontend/package.json"):
    text = read(os.path.join(ROOT, path))
    m = re.search(r'"engines":\s*\{\s*"node":\s*"([^"]+)"', text)
    print("  %-22s node=%s" % (path, m.group(1) if m else "not declared"))
