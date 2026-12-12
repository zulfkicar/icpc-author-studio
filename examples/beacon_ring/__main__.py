"""Start the standard Studio on a fresh copy of the Beacon Ring source files."""
import argparse
import os
from pathlib import Path
import tempfile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8787)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("Choose a port between 1 and 65535.")

    source = Path(__file__).resolve().parent / "package"
    scratch = source.parents[2] / "tmp"
    scratch.mkdir(exist_ok=True)
    session = Path(tempfile.mkdtemp(prefix="beacon-ring-", dir=scratch))
    # Ignore account and worker overrides in this example process only.
    for name in tuple(os.environ):
        if name.startswith("AUTHOR_AGENT_"):
            os.environ.pop(name)
    os.environ.update(AUTHOR_AGENT_ENGINE_LIVE_MODEL="0",
                      AUTHOR_AGENT_ENGINE_ROOT=str(session / "engine"),
                      AUTHOR_AGENT_WORKSPACES_ROOT=str(session / "workspaces"))
    from author_studio import config

    config.STATE_DIR = session / "settings"
    config.CONFIG_PATH = config.STATE_DIR / "config.json"
    from author_studio import server, winutil
    from author_studio.packages import workspace

    winutil.prepare()
    with server.ThreadingHTTPServer(("127.0.0.1", args.port), server.Handler) as http:
        slug = workspace.create(
            "Beacon Ring", "Count consecutive lit beacons around a circle.",
            {"author": "Author Studio example", "shortName": "B", "license": "unknown",
             "source": "Author Studio example"}, manual=True,
        )["slug"]
        for file in sorted(source.rglob("*")):
            if file.suffix in {".tex", ".py", ".in", ".ans", ".yaml"} and file.is_file():
                workspace.write_text(slug, file.relative_to(source).as_posix(),
                                     file.read_text("utf-8"), source="example")
        print(f"Working copy: {workspace.ws_path(slug)}", flush=True)
        print(f"Open http://127.0.0.1:{args.port}/#workspace={slug}", flush=True)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
