#!/usr/bin/env python3
"""Update videos.json from the 夜更かし神社の社務所 YouTube channel.

Uses the yt-dlp CLI (no API key, no credentials). On any failure or an
empty result, exits non-zero and leaves videos.json untouched.
"""

import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

CHANNEL = {
    "name": "夜更かし神社の社務所",
    "handle": "@yofukashi-jinja",
    "url": "https://www.youtube.com/@yofukashi-jinja",
}
CHANNEL_VIDEOS_URL = "https://www.youtube.com/@yofukashi-jinja/videos"
VIDEO_ID_RE = re.compile(r"^[\w-]{11}$")
OUTPUT_PATH = Path(__file__).resolve().parent / "videos.json"


def fail(message: str) -> int:
    print(f"error: {message}", file=sys.stderr)
    return 1


def main() -> int:
    try:
        result = subprocess.run(
            [
                "yt-dlp",
                "--flat-playlist",
                "--dump-single-json",
                "--no-warnings",
                CHANNEL_VIDEOS_URL,
            ],
            capture_output=True,
            text=True,
            timeout=600,
            check=False,
        )
    except FileNotFoundError:
        return fail("yt-dlp not found; install it with: pip install yt-dlp")
    except subprocess.TimeoutExpired:
        return fail("yt-dlp timed out")

    if result.returncode != 0:
        return fail(f"yt-dlp exited with code {result.returncode}: {result.stderr.strip()[:500]}")

    try:
        data = json.loads(result.stdout)
    except json.JSONDecodeError as exc:
        return fail(f"could not parse yt-dlp output as JSON: {exc}")

    entries = data.get("entries") if isinstance(data, dict) else None
    if not entries:
        return fail("yt-dlp returned no entries; videos.json left untouched")

    videos = []
    seen = set()
    for entry in entries:
        if not isinstance(entry, dict):
            continue
        video_id = entry.get("id")
        title = entry.get("title")
        if not isinstance(video_id, str) or not VIDEO_ID_RE.match(video_id):
            continue
        if video_id in seen:
            continue
        seen.add(video_id)
        videos.append(
            {
                "position": len(videos),
                "title": title if isinstance(title, str) else "",
                "videoId": video_id,
            }
        )

    if not videos:
        return fail("no valid videos found; videos.json left untouched")

    payload = {
        "channel": CHANNEL,
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z",
        "videos": videos,
    }

    # Write atomically: only replace videos.json once the new file is complete.
    fd, tmp_path = tempfile.mkstemp(dir=str(OUTPUT_PATH.parent), suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
        os.replace(tmp_path, OUTPUT_PATH)
    except BaseException:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise

    print(f"updated {OUTPUT_PATH} with {len(videos)} videos")
    return 0


if __name__ == "__main__":
    sys.exit(main())
