"""Rewrite follow-up questions so they can be searched on their own.

"What else did she say about that?" finds nothing useful by itself. Using the chat history,
the small model turns it into e.g. "What else did Asha Rao say about hiring engineers?".
"""

import logging

from pydantic import BaseModel, ValidationError

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.services.llm import LLMClient

logger = logging.getLogger(__name__)

HISTORY_TURNS = 6
MAX_TURN_CHARS = 1000
MAX_QUESTION_CHARS = 2000

REWRITE_PROMPT = """Rewrite the user's latest question as one standalone search question.
- Use the conversation only to replace references like 'he', 'that' or 'the second one'.
- Keep names, tools and technical terms exactly as written.
- If the question is already standalone, return it unchanged.
- Do not answer the question and do not add new facts."""


class StandaloneQuestion(BaseModel):
    question: str


async def rewrite_question(
    llm: LLMClient,
    question: str,
    history: list[dict] | None,
) -> str:
    """Return a standalone question. Falls back to the original if rewriting fails."""
    settings = get_settings()
    turns = [
        f"{turn['role']}: {str(turn['content'])[:MAX_TURN_CHARS]}"
        for turn in (history or [])[-HISTORY_TURNS:]
        if turn.get("role") in {"user", "assistant"} and turn.get("content")
    ]

    if not settings.query_rewrite_enabled or not turns:
        return question

    conversation = "\n".join(turns)

    try:
        result = await llm.astructured(
            [
                {"role": "system", "content": REWRITE_PROMPT},
                {
                    "role": "user",
                    "content": f"Conversation:\n{conversation}\n\nLatest question: {question}",
                },
            ],
            StandaloneQuestion,
            model=settings.llm_small_model,
        )
    except (AppError, ValidationError) as exc:
        logger.warning("Question rewrite failed; using the original question: %s", exc)
        return question

    return result.question.strip()[:MAX_QUESTION_CHARS] or question
