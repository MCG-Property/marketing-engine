# One Facebook and Instagram draft every six hours. Nothing is published.
# Schedule: 15 */6 * * *
# Text model: openai/gpt-6-luna. Still model: the profile default, x-ai/grok-imagine-image-2.0.
# Keep the topic and type lists aligned with src/intelligence/suggest.ts.

import fcntl
import json
import re
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

root = Path("/root/.hermes/profiles/marketingprojectlead")
hermes = "/root/.local/bin/hermes"
base = "https://marketing-engine-bice-gamma.vercel.app"
inbox_url = base + "/approvals/inbox"
work_url = base + "/approvals/work"

topics = [
    "property and market education",
    "listings and property stories",
    "Shoalhaven life",
    "people and trust",
    "community campaigns",
    "home, design and culture",
]
types = [
    "New listing",
    "Open home",
    "Auction",
    "Sold",
    "Property feature",
    "Market update",
    "Property tip",
    "Local spotlight",
    "Team profile",
    "Community event",
]


def load_env() -> dict[str, str]:
    env = {}
    for path in root.iterdir():
        if not path.is_file() or not path.name.endswith("env"):
            continue
        for line in path.read_text(errors="ignore").splitlines():
            if not line or line.lstrip().startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            env[key.strip()] = value.strip().strip("\"'")
    return env


def headers(env: dict[str, str], content_type: str) -> dict[str, str]:
    return {
        "authorization": "Bearer " + env.get("APPROVAL_BRIDGE_SECRET", ""),
        "x-vercel-protection-bypass": env.get("VERCEL_AUTOMATION_BYPASS_SECRET", ""),
        "content-type": content_type,
    }


def request(url: str, env: dict[str, str], data: bytes | None, content_type: str, timeout: int) -> tuple[int, bytes]:
    call = urllib.request.Request(url, data=data, method="POST" if data is not None else "GET", headers=headers(env, content_type))
    try:
        with urllib.request.urlopen(call, timeout=timeout) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()


def acceptable(caption: str) -> bool:
    if len(caption) < 8 or len(caption) > 500:
        return False
    return re.search(r"\$|\bprice\b|\bsold\b|\binspection\b|\bstatistic\b|\btestimonial\b", caption, re.I) is None


def parse(raw: str) -> tuple[str, str] | None:
    caption = re.search(r"^CAPTION:\s*(.+)$", raw, re.I | re.M)
    scene = re.search(r"^IMAGE:\s*(.+)$", raw, re.I | re.M)
    if not caption or not scene:
        return None
    text = caption.group(1).strip()
    picture = re.sub(r"[0-9$]", "", scene.group(1)).strip()[:180]
    if not acceptable(text) or len(picture) < 8:
        return None
    return text, picture


def suggest(prompt: str) -> str:
    result = subprocess.run(
        [
            hermes, "-p", "marketingprojectlead", "--safe-mode",
            "--provider", "openrouter", "--model", "openai/gpt-6-luna", "-z", prompt,
        ],
        capture_output=True,
        text=True,
        timeout=40,
    )
    return result.stdout if result.returncode == 0 else ""


def still(prompt: str) -> bytes | None:
    code = (
        "import os, sys\n"
        "os.environ['HERMES_HOME'] = '/root/.hermes/profiles/marketingprojectlead'\n"
        "sys.path.insert(0, '/root/hermes-agent')\n"
        "from plugins.image_gen.openrouter import _build_providers\n"
        "prompt = sys.stdin.read()\n"
        "result = _build_providers()[0].generate(prompt, aspect_ratio='square')\n"
        "path = result.get('image') if result.get('success') else ''\n"
        "if not isinstance(path, str) or not path:\n"
        "    raise SystemExit(1)\n"
        "sys.stdout.buffer.write(open(path, 'rb').read())\n"
    )
    result = subprocess.run(
        ["/root/hermes-agent/venv/bin/python", "-c", code],
        input=prompt.encode(),
        capture_output=True,
        timeout=90,
    )
    if result.returncode != 0 or len(result.stdout) < 32:
        return None
    return result.stdout


def send(text: str) -> int:
    result = subprocess.run(
        [hermes, "-p", "marketingprojectlead", "send", "--to", "whatsapp", "-q"],
        input=text,
        capture_output=True,
        text=True,
    )
    return result.returncode


def main() -> None:
    lock = (root / "suggest-draft.lock").open("a")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("busy")
        return
    env = load_env()
    if not env.get("APPROVAL_BRIDGE_SECRET") or not env.get("VERCEL_AUTOMATION_BYPASS_SECRET"):
        print("bridge missing")
        return
    tick = int(time.time() // 21600)
    ident = "d" + format(tick, "x")
    topic = topics[tick % len(topics)]
    kind = types[tick % len(types)]
    status, body = request(inbox_url, env, None, "application/json", 30)
    if status != 200:
        print("inbox", status)
    else:
        found = json.loads(body.decode(errors="ignore") or "{}")
        items = found.get("items") if isinstance(found, dict) else []
        if not isinstance(items, list):
            items = []
        existing = next((item for item in items if isinstance(item, dict) and item.get("id") == ident), None)
        rejected = root / "rejected-drafts.txt"
        seen = set(rejected.read_text(errors="ignore").split()) if rejected.exists() else set()
        if isinstance(existing, dict) and existing.get("image"):
            print("draft exists", ident)
        elif isinstance(existing, dict):
            scene = "an ordinary Australian home interior with clear space"
            save_still(env, ident, topic, kind, scene)
        elif ident in seen:
            print("caption rejected", ident)
        else:
            prompt = "\n".join([
                "Write two lines for one MCG Property social draft.",
                "Topic: " + topic,
                "Type: " + kind,
                "CAPTION: one sentence, under 25 words. No price, sale, inspection, review, or statistic.",
                "IMAGE: one ordinary scene, under 20 words. No text, people, or address.",
                "Output only those two lines.",
            ])
            parsed = parse(suggest(prompt))
            if not parsed:
                with rejected.open("a") as handle:
                    handle.write(ident + "\n")
                print("caption rejected", ident)
            else:
                caption, scene = parsed
                posted, _ = request(
                    inbox_url,
                    env,
                    json.dumps({
                        "id": ident,
                        "kind": "post",
                        "channel": "Facebook + Instagram",
                        "text": caption + "\n\n" + topic + " · " + kind,
                    }).encode(),
                    "application/json",
                    30,
                )
                print("draft", ident, posted)
                if posted == 200:
                    save_still(env, ident, topic, kind, scene)
    work, payload = request(work_url, env, b"{}", "application/json", 70)
    drafted = 0
    checked = "-"
    if work == 200:
        try:
            data = json.loads(payload.decode(errors="ignore") or "{}")
        except json.JSONDecodeError:
            data = {}
        if isinstance(data, dict) and isinstance(data.get("checked"), int):
            checked = str(data["checked"])
        prompt = data.get("prompt") if isinstance(data, dict) else None
        key = data.get("key") if isinstance(data, dict) else None
        if isinstance(prompt, str) and isinstance(key, str) and key:
            reply = suggest(prompt).strip()[:500]
            if reply and len(reply) >= 8 and re.search(r"kill switch|publishing_enabled|community_reply", reply, re.I) is None:
                saved, saved_body = request(
                    work_url,
                    env,
                    json.dumps({"key": key, "reply": reply}).encode(),
                    "application/json",
                    70,
                )
                if saved == 200:
                    try:
                        stored = json.loads(saved_body.decode(errors="ignore") or "{}")
                    except json.JSONDecodeError:
                        stored = {}
                    if isinstance(stored, dict) and stored.get("saved") is True:
                        drafted = 1
                        notice = stored.get("notice")
                        if isinstance(notice, str) and notice.strip():
                            send(notice.strip()[:500])
    print("enquiries", work, "checked", checked, "drafted", drafted)


def save_still(env: dict[str, str], ident: str, topic: str, kind: str, scene: str) -> None:
    picture = (
        "Create a square 1:1 black-and-white background still for an MCG Property tile.\n"
        "Topic: " + topic + ". Type: " + kind + ".\n"
        "Requested scene: " + scene + ".\n"
        "Exclude all text, logos, watermarks, recognisable people, street numbers and identifiable properties.\n"
        "Make no representation of a real listing, a sale, an inspection, or a real person.\n"
    )
    data = still(picture)
    if not data:
        print("still missed", ident)
        return
    saved, _ = request(inbox_url + "/media?id=" + ident, env, data, "image/jpeg", 30)
    print("still", ident, saved)


if __name__ == "__main__":
    main()
