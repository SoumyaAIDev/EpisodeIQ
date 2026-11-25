import pytest

from app.ingestion.youtube import extract_video_id
from app.rag.chunking import chunk_segments
from app.summarization.map_reduce import split_into_sections
from app.utils.time_format import format_timestamp, parse_timestamp, youtube_link


@pytest.mark.parametrize(
    "url",
    [
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=10s",
        "https://youtu.be/dQw4w9WgXcQ?si=abc",
        "https://www.youtube.com/shorts/dQw4w9WgXcQ",
        "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
    ],
)
def test_valid_youtube_urls(url: str) -> None:
    assert extract_video_id(url) == "dQw4w9WgXcQ"


@pytest.mark.parametrize(
    "url",
    [
        "https://vimeo.com/123",
        "https://evil.com/watch?v=dQw4w9WgXcQ",
        "not a url",
        "https://www.youtube.com/watch?v=short",
    ],
)
def test_invalid_youtube_urls(url: str) -> None:
    assert extract_video_id(url) is None


def test_timestamps() -> None:
    assert format_timestamp(754.9) == "12:34"
    assert format_timestamp(3725) == "1:02:05"
    assert parse_timestamp("12:34") == 754
    assert parse_timestamp("1:02:05") == 3725
    assert parse_timestamp(90) == 90

    assert (
        youtube_link("abcdefghijk", 754.2)
        == "https://www.youtube.com/watch?v=abcdefghijk&t=754s"
    )

    assert youtube_link(None, 10) is None

    with pytest.raises(ValueError):
        parse_timestamp("abc")


def test_chunking_keeps_timestamps_and_overlap() -> None:
    segments = [
        {
            "start": i * 5.0,
            "end": i * 5.0 + 5,
            "text": f"word{i}",
        }
        for i in range(40)
    ]

    chunks = chunk_segments(segments, target_seconds=75)

    assert [c.index for c in chunks] == list(range(len(chunks)))
    assert chunks[0].start_seconds == 0
    assert chunks[-1].end_seconds == 200

    # overlap: each chunk starts with the last segment of the previous one
    for prev, nxt in zip(chunks, chunks[1:]):
        assert nxt.content.split()[0] == prev.content.split()[-1]

    # every segment appears in some chunk
    joined = " ".join(c.content for c in chunks)
    assert all(f"word{i}" in joined.split() for i in range(40))


def test_chunking_empty() -> None:
    assert chunk_segments([]) == []


def test_sections_split_every_ten_minutes() -> None:
    segments = [
        {
            "start": i * 60.0,
            "end": i * 60.0 + 60,
            "text": "x",
        }
        for i in range(25)
    ]

    sections = split_into_sections(segments)

    assert [s["start"] for s in sections] == [0, 600, 1200]