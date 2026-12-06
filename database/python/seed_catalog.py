import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import json5
from psycopg.types.json import Jsonb

from db import connect_database


ROOT_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT_DIR / "src" / "data"
CATALOG_AS_OF = datetime(2026, 12, 1, 16, tzinfo=timezone.utc)


def _read_array(
    source_path: Path,
    constant_name: str,
    *,
    all_topic_ids: list[str] | None = None,
) -> list[dict]:
    """Read a static exported TypeScript array without executing the source file."""
    source = source_path.read_text(encoding="utf-8")
    declaration = re.search(
        rf"export\s+const\s+{re.escape(constant_name)}\b",
        source,
    )
    if declaration is None:
        raise ValueError(f"{constant_name} was not found in {source_path}.")

    assignment = source.find("=", declaration.end())
    start = source.find("[", assignment + 1)
    if assignment < 0 or start < 0:
        raise ValueError(f"{constant_name} is not an array in {source_path}.")

    depth = 0
    quote = None
    escaped = False
    line_comment = False
    block_comment = False
    index = start
    while index < len(source):
        character = source[index]
        next_character = source[index + 1] if index + 1 < len(source) else ""

        if line_comment:
            if character == "\n":
                line_comment = False
        elif block_comment:
            if character == "*" and next_character == "/":
                block_comment = False
                index += 1
        elif quote:
            if escaped:
                escaped = False
            elif character == "\\":
                escaped = True
            elif character == quote:
                quote = None
        elif character == "/" and next_character == "/":
            line_comment = True
            index += 1
        elif character == "/" and next_character == "*":
            block_comment = True
            index += 1
        elif character in ("'", '"', "`"):
            quote = character
        elif character == "[":
            depth += 1
        elif character == "]":
            depth -= 1
            if depth == 0:
                array_source = source[start : index + 1]
                dynamic_expression = "ALL_TOPICS.map((t) => t.id)"
                if dynamic_expression in array_source:
                    if all_topic_ids is None:
                        raise ValueError(
                            f"{constant_name} needs topic IDs to resolve "
                            f"{dynamic_expression}."
                        )
                    array_source = array_source.replace(
                        dynamic_expression,
                        json.dumps(all_topic_ids),
                    )
                parsed = json5.loads(array_source)
                if not isinstance(parsed, list):
                    raise ValueError(f"{constant_name} did not parse as an array.")
                return parsed
        index += 1

    raise ValueError(f"{constant_name} has an unterminated array in {source_path}.")


def _jsonb(value: dict | list | None) -> Jsonb:
    return Jsonb(value if value is not None else {})


def _seed_academies(cursor, academies: list[dict]) -> None:
    for academy in academies:
        cursor.execute(
            """
            INSERT INTO academies (
              id, academy_number, title, subtitle, description, level_label, icon_name
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
              academy_number = EXCLUDED.academy_number,
              title = EXCLUDED.title,
              subtitle = EXCLUDED.subtitle,
              description = EXCLUDED.description,
              level_label = EXCLUDED.level_label,
              icon_name = EXCLUDED.icon_name
            """,
            (
                academy["id"],
                academy["number"],
                academy["title"],
                academy["subtitle"],
                academy["description"],
                academy["levelLabel"],
                academy["iconName"],
            ),
        )


def _seed_paths(cursor, paths: list[dict]) -> None:
    for path in paths:
        cursor.execute(
            """
            INSERT INTO learning_paths (
              id, title, subtitle, description, target_audience, estimated_weeks
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
              title = EXCLUDED.title,
              subtitle = EXCLUDED.subtitle,
              description = EXCLUDED.description,
              target_audience = EXCLUDED.target_audience,
              estimated_weeks = EXCLUDED.estimated_weeks
            """,
            (
                path["id"],
                path["title"],
                path["subtitle"],
                path["description"],
                path["targetAudience"],
                path["estimatedWeeks"],
            ),
        )
        cursor.execute(
            "DELETE FROM learning_path_academies WHERE learning_path_id = %s",
            (path["id"],),
        )
        for position, academy_id in enumerate(path["academyIds"], start=1):
            cursor.execute(
                """
                INSERT INTO learning_path_academies (
                  learning_path_id, academy_id, position
                )
                VALUES (%s, %s, %s)
                """,
                (path["id"], academy_id, position),
            )
        cursor.execute(
            "DELETE FROM learning_path_topics WHERE learning_path_id = %s",
            (path["id"],),
        )
        for position, topic_id in enumerate(path["requiredTopicIds"], start=1):
            cursor.execute(
                """
                INSERT INTO learning_path_topics (
                  learning_path_id, topic_id, position, is_required
                )
                VALUES (%s, %s, %s, true)
                """,
                (path["id"], topic_id, position),
            )


def _seed_topics(cursor, topics: list[dict]) -> None:
    for topic in topics:
        cursor.execute(
            """
            INSERT INTO topics (
              id, academy_id, level, position, title, short_title, summary,
              why_it_matters, metadata, estimated_minutes, xp_lesson,
              xp_assessment, xp_mastery_bonus
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
              academy_id = EXCLUDED.academy_id,
              level = EXCLUDED.level,
              position = EXCLUDED.position,
              title = EXCLUDED.title,
              short_title = EXCLUDED.short_title,
              summary = EXCLUDED.summary,
              why_it_matters = EXCLUDED.why_it_matters,
              metadata = EXCLUDED.metadata,
              estimated_minutes = EXCLUDED.estimated_minutes,
              xp_lesson = EXCLUDED.xp_lesson,
              xp_assessment = EXCLUDED.xp_assessment,
              xp_mastery_bonus = EXCLUDED.xp_mastery_bonus
            """,
            (
                topic["id"],
                topic["academyId"],
                topic["level"],
                topic["order"],
                topic["title"],
                topic["shortTitle"],
                topic["summary"],
                topic["whyItMatters"],
                _jsonb({"relatedMarketLink": topic.get("relatedMarketLink")}),
                topic["estimatedMinutes"],
                topic["xpLesson"],
                topic["xpAssessment"],
                topic["xpMasteryBonus"],
            ),
        )
        cursor.execute(
            "DELETE FROM topic_prerequisites WHERE topic_id = %s",
            (topic["id"],),
        )
        for prerequisite_id in topic["prerequisiteTopicIds"]:
            cursor.execute(
                """
                INSERT INTO topic_prerequisites (
                  topic_id, prerequisite_topic_id, explanation
                )
                VALUES (%s, %s, %s)
                """,
                (topic["id"], prerequisite_id, topic["prerequisiteExplanation"]),
            )
        for position, step in enumerate(topic["lessonSteps"], start=1):
            content = {
                key: value
                for key, value in step.items()
                if key not in {"id", "stepType", "label", "heading"}
            }
            cursor.execute(
                """
                INSERT INTO lesson_steps (
                  topic_id, position, step_id, step_type, label, heading, content
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (topic_id, position) DO UPDATE SET
                  step_id = EXCLUDED.step_id,
                  step_type = EXCLUDED.step_type,
                  label = EXCLUDED.label,
                  heading = EXCLUDED.heading,
                  content = EXCLUDED.content
                """,
                (
                    topic["id"],
                    position,
                    step["id"],
                    step["stepType"],
                    step["label"],
                    step["heading"],
                    _jsonb(content),
                ),
            )

        assessment_id = f"assessment-{topic['id']}"
        cursor.execute(
            """
            INSERT INTO assessments (id, topic_id, title)
            VALUES (%s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title
            """,
            (assessment_id, topic["id"], f"{topic['title']} Assessment"),
        )
        for position, question in enumerate(topic["assessmentQuestions"], start=1):
            cursor.execute(
                """
                INSERT INTO assessment_questions (
                  id, assessment_id, position, question_format, format_label,
                  prompt, context_scenario, options, correct_option_index,
                  explanation, concept_tag
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                  assessment_id = EXCLUDED.assessment_id,
                  position = EXCLUDED.position,
                  question_format = EXCLUDED.question_format,
                  format_label = EXCLUDED.format_label,
                  prompt = EXCLUDED.prompt,
                  context_scenario = EXCLUDED.context_scenario,
                  options = EXCLUDED.options,
                  correct_option_index = EXCLUDED.correct_option_index,
                  explanation = EXCLUDED.explanation,
                  concept_tag = EXCLUDED.concept_tag
                """,
                (
                    question["id"],
                    assessment_id,
                    position,
                    question["format"],
                    question["formatLabel"],
                    question["question"],
                    question.get("contextScenario"),
                    _jsonb(question["options"]),
                    question["correctIndex"],
                    question["explanation"],
                    question["conceptTag"],
                ),
            )


def _seed_instrument(
    cursor,
    *,
    instrument_id: str,
    asset_type: str,
    symbol: str,
    name: str,
    category: str,
    risk_level: str | None,
    price: float,
    change_percent: float,
    details: dict,
    history: list[float],
    history_days: int,
) -> None:
    cursor.execute(
        """
        INSERT INTO market_instruments (
          id, asset_type, symbol, name, category, risk_level, base_price, details
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (id) DO UPDATE SET
          asset_type = EXCLUDED.asset_type,
          symbol = EXCLUDED.symbol,
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          risk_level = EXCLUDED.risk_level,
          base_price = EXCLUDED.base_price,
          details = EXCLUDED.details
        """,
        (
            instrument_id,
            asset_type,
            symbol,
            name,
            category,
            risk_level,
            price,
            _jsonb(details),
        ),
    )
    series = history or [price]
    for index, historic_price in enumerate(series):
        observed_at = CATALOG_AS_OF - timedelta(
            days=history_days * (len(series) - index - 1) // max(len(series) - 1, 1)
        )
        change = change_percent if index == len(series) - 1 else None
        cursor.execute(
            """
            INSERT INTO market_prices (
              instrument_id, observed_at, price, change_percent
            )
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (instrument_id, observed_at) DO UPDATE
            SET price = EXCLUDED.price,
                change_percent = EXCLUDED.change_percent
            """,
            (instrument_id, observed_at, historic_price, change),
        )


def _seed_markets(
    cursor,
    indices: list[dict],
    stocks: list[dict],
    funds: list[dict],
    scenarios: list[dict],
) -> None:
    for index in indices:
        details = {
            key: value
            for key, value in index.items()
            if key not in {"id", "name", "symbol", "value", "change", "changePercent"}
        }
        _seed_instrument(
            cursor,
            instrument_id=index["id"],
            asset_type="index",
            symbol=index["symbol"],
            name=index["name"],
            category=index["exchange"],
            risk_level=None,
            price=index["value"],
            change_percent=index["changePercent"],
            details=details,
            history=index["history1Y"],
            history_days=360,
        )

    for stock in stocks:
        details = {
            key: value
            for key, value in stock.items()
            if key not in {
                "id", "symbol", "name", "sector", "riskLevel", "basePrice",
                "changePercent", "priceHistory",
            }
        }
        _seed_instrument(
            cursor,
            instrument_id=stock["id"],
            asset_type="stock",
            symbol=stock["symbol"],
            name=stock["name"],
            category=stock["sector"],
            risk_level=stock["riskLevel"],
            price=stock["basePrice"],
            change_percent=stock["changePercent"],
            details=details,
            history=stock["priceHistory"],
            history_days=270,
        )

    for fund in funds:
        details = {
            key: value
            for key, value in fund.items()
            if key not in {
                "id", "name", "shortName", "category", "riskLevel", "baseNav",
                "dailyChangePercent", "navHistory",
            }
        }
        _seed_instrument(
            cursor,
            instrument_id=fund["id"],
            asset_type="fund",
            symbol=fund["id"],
            name=fund["shortName"],
            category=fund["category"],
            risk_level=fund["riskLevel"],
            price=fund["baseNav"],
            change_percent=fund["dailyChangePercent"],
            details=details,
            history=fund["navHistory"],
            history_days=270,
        )

    for scenario in scenarios:
        cursor.execute(
            """
            INSERT INTO market_scenarios (id, name, description)
            VALUES (%s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              description = EXCLUDED.description
            """,
            (
                scenario["id"],
                scenario["label"],
                f'{scenario["description"]} {scenario["educationalNote"]}',
            ),
        )
        cursor.execute(
            "DELETE FROM market_scenario_adjustments WHERE scenario_id = %s",
            (scenario["id"],),
        )
        for multiplier_key, asset_type in (
            ("stockMultipliers", "stock"),
            ("fundMultipliers", "fund"),
            ("indexMultipliers", "index"),
        ):
            for identifier, multiplier in scenario[multiplier_key].items():
                if asset_type == "stock":
                    cursor.execute(
                        "SELECT id FROM market_instruments WHERE symbol = %s AND asset_type = %s",
                        (identifier, asset_type),
                    )
                else:
                    cursor.execute(
                        "SELECT id FROM market_instruments WHERE id = %s AND asset_type = %s",
                        (identifier, asset_type),
                    )
                instrument = cursor.fetchone()
                if instrument is None:
                    raise ValueError(
                        f"Scenario {scenario['id']} references unknown {asset_type} {identifier}."
                    )
                cursor.execute(
                    """
                    INSERT INTO market_scenario_adjustments (
                      scenario_id, instrument_id, change_percent
                    )
                    VALUES (%s, %s, %s)
                    """,
                    (
                        scenario["id"],
                        instrument["id"],
                        round((multiplier - 1) * 100, 4),
                    ),
                )


def main() -> None:
    topics = _read_array(DATA_DIR / "curriculumPart1.ts", "CURRICULUM_TOPICS_PART_1")
    topics.extend(
        _read_array(DATA_DIR / "curriculumPart2.ts", "CURRICULUM_TOPICS_PART_2")
    )
    academies = _read_array(DATA_DIR / "curriculum.ts", "ACADEMIES")
    paths = _read_array(
        DATA_DIR / "curriculum.ts",
        "LEARNING_PATHS",
        all_topic_ids=[topic["id"] for topic in topics],
    )
    scenarios = _read_array(DATA_DIR / "markets.ts", "MARKET_SCENARIOS")
    indices = _read_array(DATA_DIR / "markets.ts", "BASE_MARKET_INDICES")
    stocks = _read_array(DATA_DIR / "markets.ts", "BASE_STOCKS")
    funds = _read_array(DATA_DIR / "markets.ts", "BASE_MUTUAL_FUNDS")

    with connect_database() as connection:
        with connection.transaction():
            with connection.cursor() as cursor:
                _seed_academies(cursor, academies)
                _seed_topics(cursor, topics)
                _seed_paths(cursor, paths)
                _seed_markets(cursor, indices, stocks, funds, scenarios)

    print(
        f"Loaded {len(academies)} academies, {len(topics)} topics, "
        f"{len(paths)} learning paths, and "
        f"{len(indices) + len(stocks) + len(funds)} market instruments."
    )


if __name__ == "__main__":
    main()
