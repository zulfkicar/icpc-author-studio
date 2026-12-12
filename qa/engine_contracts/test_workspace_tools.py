"""Real files and SQLite checkpoints, without external services."""
from langchain_core.messages import HumanMessage
from langgraph.checkpoint.base import empty_checkpoint
from langgraph.checkpoint.sqlite import SqliteSaver
import pytest

from author_studio import config, mcp_consent, mcp_server, server
from author_studio.classic import graph_agent
from author_studio.judging import verify
from author_studio.packages import workspace


@pytest.fixture
def slug(monkeypatch, tmp_path):
    monkeypatch.setattr(workspace, "WORKSPACES", tmp_path / "problems")
    monkeypatch.setattr(config, "CONFIG_PATH", tmp_path / "settings.json")
    for name in ("ENGINE_DEMO", "ENGINE_LIVE_MODEL", "API_KEY", "ISOLATE_URL", "JUDGE0_URL"):
        monkeypatch.delenv("AUTHOR_AGENT_" + name, raising=False)
    return workspace.create("Marker", manual=True)["slug"]


def test_offline_checkpoint_copy(slug):
    chat = workspace.list_chats(slug)["activeChat"]
    checkpoint = empty_checkpoint()
    checkpoint["channel_values"]["messages"] = [HumanMessage(content="Count local maxima")]
    with SqliteSaver.from_conn_string(str(workspace.checkpoint_path(slug))) as saver:
        saver.put({"configurable": {"thread_id": chat, "checkpoint_ns": ""}}, checkpoint, {}, {})
    before = graph_agent.list_history(slug, chat)
    assert before[0]["lastUser"] == "Count local maxima"
    fork = graph_agent.restore_history(slug, chat, before[0]["checkpointId"], copy=True)
    assert fork["chatId"] != chat
    assert workspace.get_chat(slug, fork["chatId"])["messages"][0]["content"] == "Count local maxima"
    assert graph_agent.list_history(slug, chat) == before


def test_mcp_preview_and_scope(slug):
    assert not mcp_consent.state(slug, create=False)["enabled"]
    assert not (workspace.ws_path(slug) / ".agent/mcp.json").exists()
    consent = mcp_consent.update(slug, {"enabled": True, "tools": {"list_files": True}, "roots": ["data/sample"]})
    rows = mcp_server.call(slug, "list_files", {}, consent)["files"]
    assert [r["path"] for r in rows if r["type"] == "file"] == ["data/sample/01.in"]
    consent["roots"] = ["."]
    assert any(r["path"] == "problem.yaml" for r in mcp_server.call(slug, "list_files", {}, consent)["files"])
    consent["tools"]["read_report"] = True
    workspace.set_report(slug, {"status": "failed", "tests": [{"actualPreview": "private-output"}]})
    result = mcp_server.call(slug, "read_report", {}, consent)
    assert result["status"] == "failed" and "private-output" not in str(result)


def test_revert_respects_external_edits(slug):
    path = "editorial/proof.md"
    workspace.write_text(slug, path, "First\n")
    edit = workspace.write_text(slug, path, "Second\n")["change"]
    workspace.resolve(slug, path).write_text("External edit\n", "utf-8")
    with pytest.raises(workspace.SnapshotConflict):
        workspace.apply_hunks(slug, edit["id"], [])
    with pytest.raises(workspace.SnapshotConflict):
        workspace.revert(slug, edit["id"])
    assert workspace.read_text(slug, path)["content"] == "External edit\n"


def test_sample_batch_and_remote_refusal(slug):
    path = "submissions/accepted/reference.py"
    workspace.write_text(slug, path, "print(int(input()) * 2)\n")
    for number in ("01", "02"):
        workspace.write_text(slug, "data/sample/" + number + ".in", number + "\n")
        workspace.write_text(slug, "data/sample/" + number + ".ans", str(int(number)*2) + "\n")
    workspace.write_text(slug, "data/secret/01.in", "4\n")
    snapshot = workspace.snapshot_hash(slug)
    assert [s["matches"] for s in verify.run_samples(slug, path, {}, snapshot, None)["samples"]] == [True, True]
    for backend in ("isolate", "judge0"):
        with pytest.raises(ValueError, match="private tests"):
            verify.run_case(slug, path, {"backend": backend, "casePath": "data/secret/01.in", "stdin": "4\n"}, snapshot)
        with pytest.raises(ValueError, match="runner address"):
            verify.run_case(slug, path, {"backend": backend, "stdin": "4\n"}, snapshot)


def test_assistant_provider_and_override(slug, monkeypatch):
    config.save({"engineLiveModel": True, "openrouterApiKey": "local-qa-key", "fallbackModel": "other"})
    options = server._file_assistant_config("openrouter")
    assert options["apiKey"] == "local-qa-key" and options["baseUrl"] == "https://openrouter.ai/api/v1"
    assert options["studioFileAssistant"] and not options["fallbackModel"]
    monkeypatch.setenv("AUTHOR_AGENT_ENGINE_LIVE_MODEL", "0")
    with pytest.raises(ValueError, match="Enable live AI"):
        server._file_assistant_config("openrouter")
