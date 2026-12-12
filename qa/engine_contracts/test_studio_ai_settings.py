"""Changing Studio's provider must not require a restart or a model call."""
from author_studio import config, server
from qa.engine_contracts.test_api_boundary import api


def test_save_and_switch_new_chat_providers(api, monkeypatch, tmp_path):
    monkeypatch.setattr(config, "CONFIG_PATH", tmp_path / "settings.json")
    for name in ("ENGINE_DEMO", "ENGINE_LIVE_MODEL", "API_KEY", "BASE_URL", "MODEL", "DECISION_MODEL"):
        monkeypatch.delenv("AUTHOR_AGENT_" + name, raising=False)
    call = api["call"]
    assert call("/api/settings")[1]["liveOverride"] is None
    assert call("/api/settings", "POST", {"openrouterModel": "invalid"})[0] == 422
    assert not config.CONFIG_PATH.exists()
    key = "test-only-local-credential"
    status, settings = call("/api/settings", "POST", {"openrouterApiKey": key, "engineLiveModel": True})
    assert status == 200 and settings["hasOpenRouterKey"] and key not in str(settings)
    assert server.engine_service() is api["service"]
    assert call("/api/engine/capabilities")[1]["providers"] == [
        {"id": "openrouter", "model": config.OPENROUTER_DEFAULT_MODEL}]
    assert call("/api/settings", "POST", {"openrouterModel": "example/model", "openrouterApiKey": ""})[0] == 200
    assert config.load()["openrouterApiKey"] == key
    assert call("/api/engine/capabilities")[1]["providers"][0]["model"] == "example/model"
    assert call("/api/settings", "POST", {"engineLiveModel": False})[0] == 200
    assert not call("/api/engine/capabilities")[1]["providers"]
    assert call("/api/engine/runs")[1]["runs"] == []
    monkeypatch.setenv("AUTHOR_AGENT_ENGINE_LIVE_MODEL", "0")
    monkeypatch.setenv("AUTHOR_AGENT_API_KEY", "local-environment-only")
    assert call("/api/settings", "POST", {"engineLiveModel": True})[1]["liveOverride"] is False
    assert not call("/api/engine/capabilities")[1]["providers"]
    assert "local-environment-only" not in config.CONFIG_PATH.read_text("utf-8")
