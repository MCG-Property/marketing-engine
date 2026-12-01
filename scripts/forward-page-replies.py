import fcntl
import json
import sqlite3
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

root = Path("/root/.hermes/profiles/marketingprojectlead")
ledger = root / "forwarded-page-replies.txt"
answered = root / "answered-page-replies.txt"
synced_ids = root / "synced-whatsapp-ids.txt"
hermes = "/root/.local/bin/hermes"
chat_url = "https://marketing-engine-bice-gamma.vercel.app/approvals/inbox/chat"
inbox_url = "https://marketing-engine-bice-gamma.vercel.app/approvals/inbox"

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

def headers(env: dict[str, str]) -> dict[str, str]:
    return {
        "authorization": "Bearer " + env.get("APPROVAL_BRIDGE_SECRET", ""),
        "x-vercel-protection-bypass": env.get("VERCEL_AUTOMATION_BYPASS_SECRET", ""),
        "content-type": "application/json",
    }

def remember(path: Path) -> set[str]:
    return set(path.read_text(errors="ignore").split()) if path.exists() else set()

def mark(path: Path, ident: str, seen: set[str]) -> None:
    with path.open("a") as handle:
        handle.write(ident + "\n")
    seen.add(ident)

def post_chat(env: dict[str, str], ident: str, role: str, text: str) -> int:
    body = json.dumps({"id": ident, "role": role, "text": text[:4000]}).encode()
    request = urllib.request.Request(chat_url, data=body, method="POST", headers=headers(env))
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            response.read()
            return response.status
    except urllib.error.HTTPError as error:
        return error.code

def send(text: str) -> int:
    result = subprocess.run(
        [hermes, "-p", "marketingprojectlead", "send", "--to", "whatsapp", "-q"],
        input=text,
        capture_output=True,
        text=True,
    )
    return result.returncode

def answer(text: str) -> tuple[int, str]:
    query = root / "page-reply-query.txt"
    query.write_text(text)
    result = subprocess.run(
        [
            hermes, "-p", "marketingprojectlead", "chat", "--oneshot", "-Q",
            "--max-turns", "8", "--run-budget", "75", "--query-file", str(query),
        ],
        capture_output=True,
        text=True,
        timeout=90,
    )
    query.unlink(missing_ok=True)
    lines = [line for line in result.stdout.splitlines() if line.strip()]
    if lines and lines[-1].lower().startswith("session"):
        lines = lines[:-1]
    return result.returncode, "\n".join(lines).strip()

def safe_id(prefix: str, raw: object) -> str:
    ident = "".join(ch for ch in f"{prefix}{raw}" if ch.isalnum() or ch in "_-")[:40]
    return ident if ident[:1].isalnum() else ""

def sync_whatsapp(env: dict[str, str]) -> None:
    database = root / "state.db"
    if not database.exists():
        return
    seen = remember(synced_ids)
    connection = sqlite3.connect(f"file:{database}?mode=ro", uri=True)
    rows = connection.execute(
        """
        select messages.id, messages.role, messages.content
        from messages
        join sessions on sessions.id = messages.session_id
        where messages.content is not null
          and messages.role in ('user', 'assistant')
          and (
            sessions.source = 'whatsapp'
            or sessions.handoff_platform = 'whatsapp'
            or coalesce(sessions.session_key, '') like '%whatsapp%'
            or coalesce(sessions.origin_json, '') like '%whatsapp%'
          )
        order by messages.id desc
        limit 40
        """
    ).fetchall()
    posted = 0
    for row in reversed(rows):
        text = str(row[2]).strip()
        ident = safe_id("m", row[0])
        if not text or not ident or ident in seen:
            continue
        role = "request" if row[1] == "assistant" else "reply"
        status = post_chat(env, ident, role, text)
        if status != 200:
            print("sync", ident, status)
            continue
        mark(synced_ids, ident, seen)
        posted += 1
    if posted:
        print("synced", posted)

def cycle(env: dict[str, str]) -> None:
    sync_whatsapp(env)
    sent = remember(ledger)
    done = remember(answered)
    request = urllib.request.Request(inbox_url, headers=headers(env))
    with urllib.request.urlopen(request, timeout=30) as response:
        body = json.load(response)
    for line in body.get("chat", []):
        ident = str(line.get("id", ""))
        text = str(line.get("text", "")).strip()
        if not ident.startswith("page") or line.get("role") != "reply" or not text:
            continue
        if ident not in sent:
            code = send(text)
            print("id", ident, "copy", code)
            if code != 0:
                continue
            mark(ledger, ident, sent)
        if ident in done:
            continue
        code, reply = answer(text)
        print("id", ident, "answer", code, "length", len(reply))
        if code != 0 or not reply:
            continue
        sent_code = send(reply)
        reply_id = safe_id("h", ident[4:])
        saved = post_chat(env, reply_id, "request", reply) if reply_id else 0
        print("id", ident, "reply", sent_code, "saved", saved)
        if sent_code != 0 or saved != 200:
            continue
        mark(answered, ident, done)

def main() -> None:
    lock = open(root / "forward-page-replies.lock", "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("busy")
        return
    env = load_env()
    while True:
        try:
            cycle(env)
        except Exception:
            print("cycle error")
        time.sleep(5)

if __name__ == "__main__":
    main()
