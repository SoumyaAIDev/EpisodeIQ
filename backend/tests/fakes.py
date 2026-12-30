"""Fake AI services for tests: deterministic, offline, free."""

import hashlib
import math
import re
from typing import Any

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage
from langchain_core.outputs import ChatGeneration, ChatResult

from app.agents.graph import REJECTED  # noqa: F401 (re-exported for tests)
from app.evaluation.judge import (
    FaithfulnessJudgement,
    RelevanceJudgement,
    ClaimCheck,
)
from app.rag.pipeline import GroundedAnswer
from app.rag.query import StandaloneQuestion
from app.rag.reranker import RerankResult
from app.schemas.insights import Chapter, Guest, PodcastInsights, Resource

DIM = 1536


def fake_embedding(text: str) -> list[float]:
    """Bag-of-words hashing: texts sharing words get similar vectors."""
    vector = [0.0] * DIM

    for word in re.findall(r"[a-z]+", text.lower()):
        if len(word) > 2:
            index = int(hashlib.md5(word.encode()).hexdigest(), 16) % DIM
            vector[index] += 1.0

    norm = math.sqrt(sum(v * v for v in vector)) or 1.0
    return [v / norm for v in vector]


INSIGHTS = PodcastInsights(
    title="Hiring AI Engineers",
    guests=[Guest(name="Asha Rao", description="CTO of a startup")],
    main_topics=["hiring", "RAG"],
    short_summary="A talk about hiring AI engineers.",
    detailed_summary="The guest explains how she hires AI engineers and evaluates RAG skills.",
    key_takeaways=["Ship real projects"],
    discussion_points=["Portfolios matter"],
    technologies=["pgvector", "LangGraph"],
    resources=[
        Resource(
            title="Designing Data-Intensive Applications",
            kind="book",
            mentioned_context="Recommended for backend fundamentals",
        )
    ],
    action_items=["Build and deploy one RAG project"],
    chapters=[
        Chapter(
            title="Intro",
            start_seconds=0,
            summary="Introductions",
        )
    ],
)


class FakeLLM:
    def __init__(self) -> None:
        self.calls: list[str] = []
        self.embedded_queries: list[str] = []
        self.standalone_question = "standalone question"
        self.ranking: list[int] = []  # empty keeps the search order

    def embed(self, texts):
        return [fake_embedding(t) for t in texts]

    def embed_query(self, text):
        return fake_embedding(text)

    async def aembed_query(self, text):
        self.embedded_queries.append(text)
        return fake_embedding(text)

    def chat(self, messages, model=None, temperature=0.2):
        self.calls.append("chat")
        return "- point one\n- point two"

    async def achat(self, messages, model=None, temperature=0.2):
        return self.chat(messages, model, temperature)

    def structured(self, messages, schema, model=None, temperature=0.0):
        self.calls.append(schema.__name__)

        if schema is PodcastInsights:
            return INSIGHTS

        if schema is GroundedAnswer:
            question = messages[-1]["content"].lower()

            if "quantum" in question:
                return GroundedAnswer(
                    answer="The podcast does not cover this.",
                    found_in_sources=False,
                    cited_sources=[],
                )

            return GroundedAnswer(
                answer="She looks for shipped projects [1].",
                found_in_sources=True,
                cited_sources=[1],
            )

        if schema is StandaloneQuestion:
            return StandaloneQuestion(question=self.standalone_question)

        if schema is RerankResult:
            return RerankResult(ranked_passages=self.ranking)

        if schema is FaithfulnessJudgement:
            return FaithfulnessJudgement(
                claims=[ClaimCheck(claim="x", supported=True)]
            )

        if schema is RelevanceJudgement:
            return RelevanceJudgement(score=5, reason="matches")

        raise AssertionError(f"Unexpected schema {schema}")

    async def astructured(self, messages, schema, model=None, temperature=0.0):
        return self.structured(messages, schema, model, temperature)


class ScriptedChatModel(BaseChatModel):
    """A chat model that replies with pre-written messages (including tool calls)."""

    script: Any  # a ScriptQueue shared across model instances (start and resume)

    @property
    def _llm_type(self) -> str:
        return "scripted"

    def bind_tools(self, tools, **kwargs):
        return self

    def _generate(self, messages, stop=None, run_manager=None, **kwargs) -> ChatResult:
        reply: AIMessage = self.script.items.pop(0)
        return ChatResult(
            generations=[
                ChatGeneration(message=reply.model_copy())
            ]
        )


class ScriptQueue:
    """Plain object (not copied by Pydantic) holding the replies still to give."""

    def __init__(self) -> None:
        self.items: list[AIMessage] = []


CAPTIONS = [
    {
        "start": 0.0,
        "end": 30.0,
        "text": "Welcome to the show. Today our guest Asha Rao talks about hiring.",
    },
    {
        "start": 30.0,
        "end": 80.0,
        "text": "When I hire AI engineers I first check if they shipped real projects.",
    },
    {
        "start": 80.0,
        "end": 140.0,
        "text": "We use pgvector and LangGraph for retrieval and agents in production.",
    },
    {
        "start": 140.0,
        "end": 200.0,
        "text": "My advice: build one RAG project, deploy it, and measure it with evals.",
    },
    {
        "start": 200.0,
        "end": 260.0,
        "text": "Read Designing Data-Intensive Applications for backend fundamentals.",
    },
]