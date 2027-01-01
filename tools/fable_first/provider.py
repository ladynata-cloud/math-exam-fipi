"""One destination, no SDK fallbacks, redirect forwarding or implicit retries."""
import json
import os
import re
import urllib.error
import urllib.request

MODEL = "claude-fable-5-2"
ENDPOINT = "https://cheapdev.store/v1/chat/completions"
MAX_OUTPUT = 2300
KEY_NAMES = ("FABLE_API_KEY", "CHEAPDEV_API_KEY", "CHEAPDEV_KEY", "FABLE_KEY")
PRIVATE = re.compile(r"(?i)(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:https?|file)://|PRIVATE KEY|"
                     r"\b(?:sk-|gh[pousr]_|github_pat_|Bearer\s+)\S+|(?:пароль|password|api[_ -]?key)\s*[:=]|"
                     r"(?:\+7|\b8)[\s(.-]*\d{3}[). -]*\d{3}[ -]*\d{2}[ -]*\d{2}\b)")


def credential():
    value = next((os.environ[k].strip() for k in KEY_NAMES if os.environ.get(k, "").strip()), "")
    if not value:
        raise RuntimeError("Fable credential missing (see README)")
    return value


def public_text(text):
    if PRIVATE.search(text) or any(os.environ.get(k) and os.environ[k] in text for k in KEY_NAMES):
        raise ValueError("private marker in handoff")
    return text


def payload(prompt, max_output=MAX_OUTPUT):
    if type(max_output) is not int or not 128 <= max_output <= 32768:
        raise ValueError("max-output must be 128..32768")
    return {"model": MODEL, "messages": [{"role": "user", "content": public_text(prompt)}],
            "max_tokens": max_output, "stream": False}


def reserve(body):
    return len(json.dumps(body, ensure_ascii=False).encode()) + body["max_tokens"] + 1024


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def invoke(body):
    req = urllib.request.Request(ENDPOINT, json.dumps(body).encode(), headers={
        "Content-Type": "application/json", "Authorization": "Bearer " + credential()})
    opener = urllib.request.build_opener(NoRedirect())
    with opener.open(req, timeout=160) as response:
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("oversized response")
    return json.loads(raw)


def usage(reply):
    raw = reply["usage"]
    result = tuple(raw[k] for k in ("prompt_tokens", "completion_tokens", "total_tokens"))
    if not all(type(v) is int and v >= 0 for v in result) or result[2] < sum(result[:2]) or result[2] == 0:
        raise ValueError("invalid usage")
    return result
