"""Document storage adapters.

DEV uses local filesystem under STORAGE_ROOT.
Production should swap to S3-compatible storage without changing callers.
"""

from __future__ import annotations

import hashlib
import uuid
from pathlib import Path

from app.core.config import get_settings


class LocalStorageAdapter:
    def __init__(self, root: Path | None = None) -> None:
        settings = get_settings()
        self.root = root or Path(getattr(settings, "storage_root", "./data/uploads"))
        self.root.mkdir(parents=True, exist_ok=True)

    def save(
        self,
        *,
        organization_id: uuid.UUID,
        filename: str,
        content: bytes,
        content_type: str,
    ) -> tuple[str, str, int]:
        org_dir = self.root / str(organization_id)
        org_dir.mkdir(parents=True, exist_ok=True)
        safe_name = Path(filename).name.replace("..", "_")
        key = f"{organization_id}/{uuid.uuid4().hex}_{safe_name}"
        path = self.root / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
        checksum = hashlib.sha256(content).hexdigest()
        return key, checksum, len(content)

    def read(self, storage_key: str) -> bytes:
        path = self.root / storage_key
        if not path.is_file():
            raise FileNotFoundError(storage_key)
        return path.read_bytes()


def get_storage() -> LocalStorageAdapter:
    return LocalStorageAdapter()
