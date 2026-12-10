from dataclasses import dataclass


@dataclass(frozen=True)
class TopicCatalogEntry:
    id: str
    order: int
    title: str
    short_title: str
    lesson_step_count: int
    xp_lesson: int
    xp_assessment: int
    xp_mastery_bonus: int
    prerequisite_topic_ids: tuple[str, ...]


@dataclass(frozen=True)
class DecisionOptionEntry:
    id: str
    is_recommended: bool


@dataclass(frozen=True)
class DecisionScenarioEntry:
    id: str
    order: int
    title: str
    required_topic_id: str
    xp_reward: int
    options: tuple[DecisionOptionEntry, ...]


# Exact 14-topic static curriculum catalog mirroring frontend/src/data/curriculum*.ts
CURRICULUM_TOPICS: tuple[TopicCatalogEntry, ...] = (
    TopicCatalogEntry("t-money", 1, "Understanding Money & Purchasing Power", "Understanding Money", 7, 40, 60, 30, ()),
    TopicCatalogEntry("t-cashflow", 2, "Income, Expenses & Net Cash Flow", "Income & Cash Flow", 7, 40, 60, 30, ("t-money",)),
    TopicCatalogEntry("t-budgeting", 3, "Practical Budgeting & Spending Trade-offs", "Budgeting Systems", 7, 45, 65, 30, ("t-cashflow",)),
    TopicCatalogEntry("t-saving", 4, "Disciplined Saving & Goal Buckets", "Saving & Goal Buckets", 7, 45, 65, 30, ("t-budgeting",)),
    TopicCatalogEntry("t-emergency", 5, "Building an Emergency Fund", "Emergency Funds", 7, 50, 70, 35, ("t-saving",)),
    TopicCatalogEntry("t-banking", 6, "Everyday Banking & Deposit Accounts", "Banking & Deposits", 7, 45, 65, 30, ("t-cashflow",)),
    TopicCatalogEntry("t-interest", 7, "Interest, Compounding & Borrowing Costs", "Interest & Borrowing", 7, 50, 75, 35, ("t-banking",)),
    TopicCatalogEntry("t-inv-basics", 8, "Investing Fundamentals: Risk, Return & Horizon", "Investing Fundamentals", 7, 55, 75, 40, ("t-saving", "t-banking")),
    TopicCatalogEntry("t-stocks", 9, "How Equities & Stocks Work", "Stocks & Equities", 7, 55, 75, 40, ("t-inv-basics",)),
    TopicCatalogEntry("t-mutual-funds", 10, "Mutual Funds: Pooled Diversification", "Mutual Funds", 7, 55, 75, 40, ("t-inv-basics",)),
    TopicCatalogEntry("t-sips", 11, "Systematic Investment Plans (SIPs)", "SIPs & Averaging", 7, 60, 80, 40, ("t-mutual-funds", "t-interest")),
    TopicCatalogEntry("t-risk-div", 12, "Risk Management & Diversification", "Risk & Diversification", 7, 60, 80, 45, ("t-stocks", "t-mutual-funds")),
    TopicCatalogEntry("t-trading", 13, "Trading Fundamentals vs. Long-Term Investing", "Trading Fundamentals", 7, 65, 85, 50, ("t-risk-div",)),
    TopicCatalogEntry("t-digital", 14, "Digital Finance, UPI Safety & Scam Defence", "Digital Finance & Safety", 7, 45, 65, 30, ("t-banking",)),
)

TOPIC_MAP: dict[str, TopicCatalogEntry] = {t.id: t for t in CURRICULUM_TOPICS}

# Exact 4 Guided Financial Decision Scenarios mirroring frontend/src/data/decisionScenarios.ts
DECISION_SCENARIOS: dict[str, DecisionScenarioEntry] = {
    "sc-stipend-budget": DecisionScenarioEntry(
        id="sc-stipend-budget",
        order=1,
        title="Allocating Your First ₹20,000 Monthly Internship Stipend",
        required_topic_id="t-budgeting",
        xp_reward=40,
        options=(
            DecisionOptionEntry("opt-untracked", False),
            DecisionOptionEntry("opt-balanced-system", True),
            DecisionOptionEntry("opt-illiquid-lock", False),
        ),
    ),
    "sc-laptop-emergency": DecisionScenarioEntry(
        id="sc-laptop-emergency",
        order=2,
        title="Handling a Sudden ₹14,000 Laptop Failure Before Semester Exams",
        required_topic_id="t-saving",
        xp_reward=40,
        options=(
            DecisionOptionEntry("opt-use-buffer", True),
            DecisionOptionEntry("opt-instant-loan", False),
            DecisionOptionEntry("opt-skip-essentials", False),
        ),
    ),
    "sc-credit-card-due": DecisionScenarioEntry(
        id="sc-credit-card-due",
        order=3,
        title='Evaluating a ₹12,000 Credit Card Bill & the "Minimum Due" Option',
        required_topic_id="t-interest",
        xp_reward=45,
        options=(
            DecisionOptionEntry("opt-min-due", False),
            DecisionOptionEntry("opt-pay-full", True),
            DecisionOptionEntry("opt-cash-advance", False),
        ),
    ),
    "sc-goal-horizon": DecisionScenarioEntry(
        id="sc-goal-horizon",
        order=4,
        title="Matching ₹30,000 to a 9-Month Post-Graduation Relocation Goal",
        required_topic_id="t-inv-basics",
        xp_reward=45,
        options=(
            DecisionOptionEntry("opt-social-tip", False),
            DecisionOptionEntry("opt-horizon-split", True),
            DecisionOptionEntry("opt-idle-checking", False),
        ),
    ),
}

LEARNING_PATHS_TOPICS: dict[str, tuple[str, ...]] = {
    "path-core": (
        "t-money", "t-cashflow", "t-budgeting", "t-saving", "t-emergency",
        "t-banking", "t-interest", "t-inv-basics", "t-stocks",
        "t-mutual-funds", "t-sips", "t-risk-div", "t-digital",
    ),
    "path-market-ready": (
        "t-money", "t-cashflow", "t-budgeting", "t-saving", "t-emergency",
        "t-banking", "t-interest", "t-inv-basics", "t-stocks",
        "t-mutual-funds", "t-sips", "t-risk-div", "t-trading", "t-digital",
    ),
    "path-first-year": (
        "t-money", "t-cashflow", "t-budgeting", "t-saving",
        "t-emergency", "t-banking", "t-interest", "t-digital",
    ),
}
