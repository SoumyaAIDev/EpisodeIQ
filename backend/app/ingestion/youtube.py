"""YouTube helpers: validate URLs, fetch title/channel, fetch captions (no audio download)."""

import logging
import re
from dataclasses import dataclass

import httpx
import requests
from youtube_transcript_api import (
    IpBlocked,
    NoTranscriptFound,
    RequestBlocked,
    TranscriptsDisabled,
    VideoUnavailable,
    YouTubeTranscriptApi,
    YouTubeTranscriptApiException,
)

logger = logging.getLogger(__name__)

_VIDEO_ID = r"([A-Za-z0-9_-]{11})"
_PATTERNS = [
    re.compile(
        rf"^https?://(?:www\.|m\.|music\.)?youtube\.com/watch\?(?:.*&)?v={_VIDEO_ID}(?:[&#].*)?$"
    ),
    re.compile(rf"^https?://youtu\.be/{_VIDEO_ID}(?:[?&#].*)?$"),
    re.compile(
        rf"^https?://(?:www\.|m\.)?youtube\.com/(?:shorts|embed|live)/{_VIDEO_ID}(?:[/?&#].*)?$"
    ),
]


class CaptionsUnavailableError(Exception):
    """The video has no captions; the user should upload audio instead."""


class CaptionsFetchError(Exception):
    """YouTube refused or failed the request (for example, blocked server IP)."""


@dataclass
class VideoMetadata:
    title: str | None
    channel_name: str | None


def extract_video_id(url: str) -> str | None:
    """Return the 11-character video id, or None if this is not a YouTube video URL."""
    url = url.strip()
    for pattern in _PATTERNS:
        match = pattern.match(url)
        if match:
            return match.group(1)
    return None


def canonical_url(video_id: str) -> str:
    return f"https://www.youtube.com/watch?v={video_id}"


def fetch_metadata(video_id: str) -> VideoMetadata:
    """Title and channel from YouTube's public oEmbed endpoint (no API key needed)."""
    try:
        response = httpx.get(
            "https://www.youtube.com/oembed",
            params={"url": canonical_url(video_id), "format": "json"},
            timeout=10,
        )
        response.raise_for_status()
        data = response.json()
        return VideoMetadata(
            title=data.get("title"),
            channel_name=data.get("author_name"),
        )
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("oEmbed lookup failed for %s: %s", video_id, exc)
        return VideoMetadata(title=None, channel_name=None)


def fetch_captions(video_id: str, languages: list[str]) -> tuple[list[dict], str]:
    """Return (segments, language_code). Segments are [{start, end, text}].

    Tries the preferred languages first, then any available transcript.
    """
    api = YouTubeTranscriptApi()
    try:
        try:
            fetched = api.fetch(video_id, languages=languages)
        except NoTranscriptFound:
            available = list(api.list(video_id))
            if not available:
                raise
            fetched = available[0].fetch()
    except (TranscriptsDisabled, NoTranscriptFound, VideoUnavailable) as exc:
        raise CaptionsUnavailableError(str(exc).splitlines()[0]) from exc
    except (RequestBlocked, IpBlocked) as exc:
        raise CaptionsFetchError(
            "YouTube blocked the caption request from this server. "
            "Try again later, or upload the audio file instead."
        ) from exc
    except requests.RequestException as exc:
        raise CaptionsFetchError(
            "Could not reach YouTube. Check the internet connection and try again."
        ) from exc
    except YouTubeTranscriptApiException as exc:
        raise CaptionsFetchError(
            f"Could not fetch captions: {str(exc).splitlines()[0]}"
        ) from exc

    segments = []
    for snippet in fetched.snippets:
        text = " ".join(snippet.text.split())  # collapse newlines and extra spaces
        if text:
            segments.append(
                {
                    "start": float(snippet.start),
                    "end": float(snippet.start + snippet.duration),
                    "text": text,
                }
            )

    return segments, fetched.language_code