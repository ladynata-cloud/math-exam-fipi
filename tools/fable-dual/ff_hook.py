"""Integration points for the owner of the existing ff job and budget.

No network, provider secrets, private imports or extra queue. The installed
worker owns the job, context validation, prepaid reservation and provider call.
"""
import os
from policy import FABLE, encode, require, sha


def bind(journal, key, stage, *, job, campaign, model, prepaid, fallback,
         duplicate_checked, reserve_tokens, remaining_tokens, send_once, unsent=None):
    """Send one stage through an existing worker callback. Never auto-retry.

    send_once is a trusted callable of the installed ff worker, not a name,
    command or URL taken from a task. Bind it only after its native preflight.
    It returns {receipt: ..., answer: ...}, or None for asynchronous delivery.
    """
    require(stage in ("f.solve", "f.review"), "Fable stage required")
    require(type(job) is int and job > 0 and key.split("/", 1)[0] == campaign, "wrong native job")
    require(model == FABLE and prepaid is True and fallback is False, "provider or payment mismatch")
    require(duplicate_checked is True, "native deduplication required")
    require(type(reserve_tokens) is int and type(remaining_tokens) is int
            and 0 < reserve_tokens <= remaining_tokens, "insufficient or unknown prepaid reservation")
    require(callable(send_once), "no native ff sender")
    native = dict(campaign=campaign, job=job, worker_pid=os.getpid(), reserve_tokens=reserve_tokens)
    request = journal.claim(key, stage, native=native, unsent=unsent)
    # The persisted claim remains pending on timeout. Reconcile via accept(),
    # never redispatch a paid call after an ambiguous disconnect.
    request_id = sha(encode([key, stage, request["digest"]]))
    result = send_once(job=job, stage=stage, model=FABLE, prompt=request["prompt"],
                       digest=request["digest"], request_id=request_id, reserve_tokens=reserve_tokens)
    if result is not None:
        accept(journal, key, stage, job, result)
    return request_id


def accept(journal, key, stage, job, result):
    """Complete a reserved stage from the same job even after worker restart."""
    require(stage in ("f.solve", "f.review"), "wrong lane")
    receipt = result["receipt"]
    with journal.transaction() as data:
        native = data[key]["events"][stage]["native"]
        require(native["job"] == job, "wrong native job")
    journal.record(key, stage, receipt, result["answer"], native_job=job)
