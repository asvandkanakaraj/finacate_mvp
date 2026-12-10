from typing import Any

import httpx

from app.core.config import Settings

REQUIRED_MVP_TABLES = (
    "institutions",
    "learning_paths",
    "cohorts",
    "educators",
    "students",
    "student_topic_progress",
    "assessment_attempts",
    "decision_practice_attempts",
)


class SupabaseNotConfiguredError(Exception):
    """Raised when SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing."""


class SupabaseUpstreamError(Exception):
    """Raised when Supabase returns an unexpected HTTP error."""

    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


class SupabaseRestClient:
    """
    Beginner-friendly server-side Supabase PostgREST client.

    Uses SUPABASE_SERVICE_ROLE_KEY strictly inside the Python backend so the
    privileged service-role secret is never exposed to browser JavaScript.
    """

    def __init__(self, settings: Settings, http_client: httpx.Client | None = None) -> None:
        self._settings = settings
        self._external_client = http_client

    @property
    def is_configured(self) -> bool:
        return self._settings.is_supabase_configured

    def _headers(self, prefer: str | None = None) -> dict[str, str]:
        if not self.is_configured:
            raise SupabaseNotConfiguredError(
                "Supabase credentials are not configured in backend/.env."
            )
        key = self._settings.supabase_service_role_key.get_secret_value().strip()
        headers = {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    def _rest_url(self, table: str) -> str:
        return f"{self._settings.normalized_supabase_url}/rest/v1/{table}"

    def _request(
        self,
        method: str,
        table: str,
        *,
        params: dict[str, str] | None = None,
        json_body: Any = None,
        prefer: str | None = None,
    ) -> Any:
        headers = self._headers(prefer=prefer)
        url = self._rest_url(table)

        if self._external_client is not None:
            resp = self._external_client.request(
                method, url, params=params, json=json_body, headers=headers, timeout=8.0
            )
        else:
            with httpx.Client(timeout=8.0) as client:
                resp = client.request(
                    method, url, params=params, json=json_body, headers=headers
                )

        if resp.status_code >= 400:
            safe_detail = f"Supabase REST error ({resp.status_code}) on table '{table}'."
            try:
                err_json = resp.json()
                if isinstance(err_json, dict) and err_json.get("message"):
                    safe_detail = f"{safe_detail} {err_json['message']}"
            except Exception:
                pass
            raise SupabaseUpstreamError(resp.status_code, safe_detail)

        if not resp.text:
            return []
        return resp.json()

    def select(self, table: str, params: dict[str, str] | None = None) -> list[dict[str, Any]]:
        data = self._request("GET", table, params=params)
        return data if isinstance(data, list) else [data]

    def insert(self, table: str, payload: dict[str, Any] | list[dict[str, Any]]) -> list[dict[str, Any]]:
        data = self._request("POST", table, json_body=payload, prefer="return=representation")
        return data if isinstance(data, list) else [data]

    def upsert(
        self,
        table: str,
        payload: dict[str, Any] | list[dict[str, Any]],
        on_conflict: str,
    ) -> list[dict[str, Any]]:
        data = self._request(
            "POST",
            table,
            params={"on_conflict": on_conflict},
            json_body=payload,
            prefer="resolution=merge-duplicates,return=representation",
        )
        return data if isinstance(data, list) else [data]

    def update(
        self,
        table: str,
        filters: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        data = self._request(
            "PATCH",
            table,
            params=filters,
            json_body=payload,
            prefer="return=representation",
        )
        return data if isinstance(data, list) else [data]

    def check_connection_status(self) -> dict[str, Any]:
        """
        Honestly verifies whether Supabase is configured, reachable, and has
        the 8 Finacate MVP tables migrated.
        """
        if not self.is_configured:
            return {
                "supabase_configured": False,
                "supabase_connected": False,
                "supabase_state": "unconfigured",
                "missing_tables": list(REQUIRED_MVP_TABLES),
                "detail": (
                    "Running in local demo mode. Add SUPABASE_URL and "
                    "SUPABASE_SERVICE_ROLE_KEY to backend/.env to connect Supabase."
                ),
            }

        missing_tables: list[str] = []
        try:
            for tbl in REQUIRED_MVP_TABLES:
                try:
                    self.select(tbl, {"select": "*", "limit": "1"})
                except SupabaseUpstreamError as exc:
                    if exc.status_code in (404, 400):
                        missing_tables.append(tbl)
                    else:
                        return {
                            "supabase_configured": True,
                            "supabase_connected": False,
                            "supabase_state": "connection_error",
                            "missing_tables": [],
                            "detail": exc.message,
                        }
        except httpx.HTTPError as exc:
            return {
                "supabase_configured": True,
                "supabase_connected": False,
                "supabase_state": "connection_error",
                "missing_tables": [],
                "detail": f"Network error reaching Supabase URL: {exc.__class__.__name__}",
            }

        if missing_tables:
            return {
                "supabase_configured": True,
                "supabase_connected": False,
                "supabase_state": "connected_needs_migration",
                "missing_tables": missing_tables,
                "detail": (
                    "Authenticated with Supabase, but required MVP tables are not created yet. "
                    "Run backend/migrations/001_finacate_mvp_schema.sql and 002_seed_demo_cohort.sql."
                ),
            }

        return {
            "supabase_configured": True,
            "supabase_connected": True,
            "supabase_state": "connected_ready",
            "missing_tables": [],
            "detail": "Connected to Supabase PostgreSQL with all 8 Finacate MVP tables verified.",
        }
