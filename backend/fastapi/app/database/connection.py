import time
from contextlib import contextmanager
from typing import Generator, Optional
from psycopg_pool import ConnectionPool
from psycopg.rows import dict_row
from app.config import get_settings

_pool: Optional[ConnectionPool] = None
_pg_status_cache: tuple[bool, float] = (False, 0.0)


def is_pg_available() -> bool:
    global _pg_status_cache
    cached_ok, checked_at = _pg_status_cache
    if time.monotonic() - checked_at < 30.0:
        return cached_ok
    try:
        with get_db_conn() as conn:
            conn.execute("SELECT 1")
        _pg_status_cache = (True, time.monotonic())
        return True
    except Exception:
        _pg_status_cache = (False, time.monotonic())
        return False


def init_db_pool() -> None:
    global _pool
    if _pool is None:
        settings = get_settings()
        _pool = ConnectionPool(
            conninfo=settings.database_url,
            min_size=0,
            max_size=10,
            timeout=2.5,
            kwargs={"row_factory": dict_row, "connect_timeout": 2},
            open=False,
        )
        _pool.open(wait=False)


def close_db_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def get_db_conn() -> Generator:
    if _pool is None:
        init_db_pool()
    assert _pool is not None
    with _pool.connection() as conn:
        yield conn
