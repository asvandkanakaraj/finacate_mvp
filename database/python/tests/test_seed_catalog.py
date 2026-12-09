import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from seed_catalog import DATA_DIR, _read_array


def test_frontend_catalog_arrays_parse_and_link() -> None:
    topics = _read_array(DATA_DIR / "curriculumPart1.ts", "CURRICULUM_TOPICS_PART_1")
    topics += _read_array(DATA_DIR / "curriculumPart2.ts", "CURRICULUM_TOPICS_PART_2")
    academies = _read_array(DATA_DIR / "curriculum.ts", "ACADEMIES")
    paths = _read_array(
        DATA_DIR / "curriculum.ts",
        "LEARNING_PATHS",
        all_topic_ids=[topic["id"] for topic in topics],
    )
    scenarios = _read_array(DATA_DIR / "markets.ts", "MARKET_SCENARIOS")
    stocks = _read_array(DATA_DIR / "markets.ts", "BASE_STOCKS")
    funds = _read_array(DATA_DIR / "markets.ts", "BASE_MUTUAL_FUNDS")
    indices = _read_array(DATA_DIR / "markets.ts", "BASE_MARKET_INDICES")

    academy_ids = {academy["id"] for academy in academies}
    topic_ids = {topic["id"] for topic in topics}

    assert topics
    assert all(topic["academyId"] in academy_ids for topic in topics)
    assert all(
        required_topic_id in topic_ids
        for path in paths
        for required_topic_id in path["requiredTopicIds"]
    )
    assert all(topic["lessonSteps"] for topic in topics)
    assert all(topic["assessmentQuestions"] for topic in topics)
    assert {scenario["id"] for scenario in scenarios} == {
        "baseline",
        "pullback",
        "tech_rally",
        "rate_ease",
    }
    assert stocks and funds and indices
