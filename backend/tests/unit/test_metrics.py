from app.evaluation import metrics


GOLD = [(100.0, 160.0)]
RETRIEVED = [
    (0.0, 75.0),
    (90.0, 165.0),
    (150.0, 225.0),
    (300.0, 375.0),
]


def test_relevance_by_overlap() -> None:
    assert metrics.overlaps((90, 165), (100, 160))
    assert not metrics.overlaps(
        (0, 100),
        (100, 160),
    )  # touching edges is not overlap


def test_precision_recall_hit_mrr() -> None:
    assert metrics.precision_at_k(RETRIEVED, GOLD, k=4) == 0.5
    assert metrics.recall_at_k(RETRIEVED, GOLD, k=4) == 1.0
    assert metrics.hit_at_k(RETRIEVED, GOLD, k=1) is False
    assert metrics.hit_at_k(RETRIEVED, GOLD, k=2) is True
    assert metrics.reciprocal_rank(RETRIEVED, GOLD) == 0.5


def test_aggregate() -> None:
    rows = [
        {
            "answerable": True,
            "precision_at_k": 0.4,
            "recall_at_k": 1.0,
            "hit": True,
            "reciprocal_rank": 1.0,
            "faithfulness": 1.0,
            "answer_relevance": 0.75,
            "abstained": False,
        },
        {
            "answerable": True,
            "precision_at_k": 0.0,
            "recall_at_k": 0.0,
            "hit": False,
            "reciprocal_rank": 0.0,
            "faithfulness": None,
            "answer_relevance": 0.25,
            "abstained": True,
        },
        {
            "answerable": False,
            "precision_at_k": None,
            "recall_at_k": None,
            "hit": None,
            "reciprocal_rank": None,
            "faithfulness": None,
            "answer_relevance": None,
            "abstained": True,
        },
    ]

    result = metrics.aggregate(rows)

    assert result["hit_rate"] == 0.5
    assert result["precision_at_k"] == 0.2
    assert result["answer_relevance"] == 0.5
    assert result["faithfulness"] == 1.0
    assert result["abstention_accuracy"] == 1.0