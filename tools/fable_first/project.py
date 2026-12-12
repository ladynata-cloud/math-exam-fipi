"""Owner-approved public project packs with offline, owner-controlled acceptance gates."""
import hashlib
import json
import os
import re
import subprocess
import tempfile
import uuid
from pathlib import Path

import provider
from profiles import roots

DEPS = roots.DEPS
CODE = ('Return only JSON {"files":{"relative/path":"complete file content", ...}}. '
        'Implement the public brief, including every listed file and no other paths.')
ROLES = {
    "plan":"Decompose the brief into implementation, educational design and acceptance tasks.",
    "method":"Develop the educational design, responses to student mistakes and interactions.",
    "qa":'Design concrete test cases for the brief. Return only JSON {"cases":[...]} with 2 to 30 cases.',
    "code":CODE, "fix":"Repair all indicated problems. " + CODE,
    "review":'Check every requirement, math and implementation. Return JSON {"pass":true or false,"reason":"brief evidence"}.',
}


def safe_path(name):
    if (not isinstance(name, str) or len(name) > 160 or not all(
            re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]*", part) for part in name.split("/"))):
        raise ValueError("invalid candidate file path")
    return name


def install(home, file, image=None):
    if file.stat().st_size > 60000:
        raise ValueError("oversized public manifest")
    spec = json.loads(file.read_text())
    if image and isinstance(spec, dict):
        if spec.get("verifier_image", image) != image:
            raise ValueError("verifier image differs from manifest")
        spec["verifier_image"] = image
    if not isinstance(spec, dict) or set(spec) != {"public_synthetic", "brief", "files", "verifier_image"}:
        raise ValueError("project fields: public_synthetic, brief, files, verifier_image")
    if spec["public_synthetic"] is not True:
        raise ValueError("project requires explicitly public synthetic material")
    if not isinstance(spec["brief"], str) or not 10 <= len(spec["brief"]) <= 24000:
        raise ValueError("invalid public brief")
    provider.public_text(spec["brief"])
    files = spec["files"]
    if not isinstance(files, list) or not 1 <= len(files) <= 24:
        raise ValueError("declare 1..24 output files")
    paths = {safe_path(path) for path in files}
    if len(paths) != len(files) or any(str(p) in paths for name in paths for p in Path(name).parents):
        raise ValueError("duplicate or overlapping file paths")
    if not re.fullmatch(r"sha256:[a-f0-9]{64}", spec["verifier_image"]):
        raise ValueError("pin a trusted local Docker verifier by image ID")
    content = json.dumps(spec, ensure_ascii=False, sort_keys=True)
    identity = hashlib.sha256(content.encode()).hexdigest()
    directory = home/"packs"
    directory.mkdir(exist_ok=True)
    dest = directory/(identity+".json")
    with tempfile.NamedTemporaryFile(dir=directory, mode="w", delete=False) as tmp:
        tmp.write(content)
    os.replace(tmp.name, dest)
    return identity


class Project:
    DEPS = DEPS
    ROLES = ROLES

    def __init__(self, home, identity):
        if not re.fullmatch(r"[0-9a-f]{64}", identity):
            raise ValueError("invalid project identity")
        raw = (home/"packs"/(identity+".json")).read_bytes()
        if hashlib.sha256(raw).hexdigest() != identity:
            raise ValueError("project manifest changed")
        self.spec = json.loads(raw)

    def brief(self, *args):
        return self.spec["brief"] + "\nPermitted candidate files: " + json.dumps(self.spec["files"])

    @staticmethod
    def validate_cases(qa):
        if not isinstance(qa.get("cases"), list) or not 2 <= len(qa["cases"]) <= 30:
            raise ValueError("expected 2..30 QA cases")

    def checked_files(self, data, qa, *args):
        files = data["files"]
        if not isinstance(files, dict) or set(files) != set(self.spec["files"]):
            raise ValueError("candidate path set differs from approved scope")
        if not all(isinstance(s, str) and s.strip() for s in files.values()):
            raise ValueError("empty or nontext file")
        self.validate_cases(qa)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name, value in files.items():
                target = root/"candidate"/safe_path(name)
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(value)
            (root/"qa.json").write_text(json.dumps(qa,ensure_ascii=False))
            # Docker gates run unprivileged with only this public, read-only snapshot.
            for path in root.rglob("*"):
                path.chmod(0o755 if path.is_dir() else 0o644)
            root.chmod(0o755)
            for gate in ("math", "program", "browser"):
                run_gate(root, self.spec["verifier_image"], gate)
        return files


def run_gate(public, image, gate):
    name = "mathexam-gate-" + uuid.uuid4().hex
    cmd = ["docker","run","--rm","--pull=never","--name",name,"--network=none",
           "--read-only","--cap-drop=ALL","--security-opt=no-new-privileges","--user","65534:65534",
           "--pids-limit=128","--memory=1g","--cpus=1","--tmpfs","/tmp:rw,size=192m",
           "--mount",f"type=bind,source={public},target=/work,readonly","--workdir","/work",
           "--entrypoint","/checks/"+gate,image]
    try:
        # Never pass container logs or generated shell commands to an agent.
        result = subprocess.run(cmd, timeout=90, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except subprocess.TimeoutExpired:
        subprocess.run(["docker","rm","-f",name], capture_output=True, timeout=15)
        raise RuntimeError("verifier timeout in " + gate) from None
    if result.returncode in (125, 126, 127):
        raise RuntimeError("verifier image or entrypoint unavailable: " + gate)
    if result.returncode:
        raise ValueError("owner acceptance gate failed: " + gate)
