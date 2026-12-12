"""Exercise the actual generator and verifier with real files and Python programs."""
from author_studio.judging import verify
from author_studio.packages import workspace
from qa.engine_contracts.test_api_boundary import api
from qa.engine_contracts.test_studio_routes import finish


def test_generation_preserves_a_newer_workspace(api, tmp_path, monkeypatch):
    monkeypatch.setattr(workspace, "WORKSPACES", tmp_path / "workspaces")
    call = api["call"]
    status, info = call("/api/workspaces", "POST", {"name": "Parity", "manual": True})
    assert status == 201
    slug = info["slug"]
    base = "/api/workspaces/" + slug
    source = "generators/parity.py"
    workspace.write_text(slug, source, "print(int(input()) % 2)\n")
    workspace.write_text(slug, "input_validators/validate.py", "import sys\nsys.exit(42 if input()=='1' else 1)\n")
    snapshot = workspace.snapshot_hash(slug)
    status, job = call(base + "/generate", "POST", {
        "path": source, "seed": 0, "count": 2, "expectedSnapshot": snapshot,
    })
    assert status in (200, 202)
    preview = finish(call, job)["result"]
    assert [(case["input"], case["valid"]) for case in preview["cases"]] == [("0\n", False), ("1\n", True)]
    assert snapshot == workspace.snapshot_hash(slug)
    target = "data/secret/seed-1.in"
    save = {"path": target, "content": "1\n", "expectedHash": None, "expectedSnapshot": snapshot}
    workspace.write_text(slug, source, "print(0)\n")
    assert call(base + "/file", "POST", save)[0] == 409
    assert not workspace.resolve(slug, target).exists()


def test_missing_answer_and_invalid_input_are_not_counterexamples(tmp_path, monkeypatch):
    monkeypatch.setattr(workspace, "WORKSPACES", tmp_path / "workspaces")
    slug = workspace.create("Identity", manual=True)["slug"]
    for path, text in {
        "data/sample/01.in": "1\n", "data/sample/01.ans": "1\n",
        "data/secret/missing.in": "2\n",
        "data/secret/invalid.in": "3\n", "data/secret/invalid.ans": "3\n",
        "submissions/accepted/identity.py": "print(input())\n",
        "submissions/wrong_answer/constant.py": "print(1)\n",
        "input_validators/validate.py": "import sys\nsys.exit(42 if input() in ('1','2') else 1)\n",
    }.items():
        workspace.write_text(slug, path, text)
    report = verify.verify(slug)
    assert report["status"] == "failed"
    assert any("Edit sections" in message for message in report["errors"])
    wrong, = report["negative"]
    assert wrong["counts"]["NO_ANSWER"] == wrong["counts"]["WA"] == 1
    assert wrong["status"] == "unresolved"
    assert not wrong.get("failures")
