import logging
from typing import Optional
from uuid import uuid4

from app.core.config import settings

logger = logging.getLogger(__name__)


class StorageService:
    """AWS S3 file storage with local fallback for development."""

    def __init__(self) -> None:
        self._s3_client = None
        if settings.AWS_ACCESS_KEY_ID and settings.AWS_SECRET_ACCESS_KEY:
            try:
                import boto3
                self._s3_client = boto3.client(
                    "s3",
                    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                    region_name=settings.AWS_REGION,
                )
            except Exception as exc:
                logger.warning("S3 client initialization failed: %s", exc)

    def upload_file(self, file_bytes: bytes, filename: str, content_type: str, folder: str = "uploads") -> str:
        key = f"{folder}/{uuid4()}-{filename}"
        if self._s3_client:
            self._s3_client.put_object(
                Bucket=settings.AWS_S3_BUCKET,
                Key=key,
                Body=file_bytes,
                ContentType=content_type,
            )
            return f"https://{settings.AWS_S3_BUCKET}.s3.{settings.AWS_REGION}.amazonaws.com/{key}"
        return f"/uploads/{key}"

    def get_presigned_url(self, key: str, expires_in: int = 3600) -> Optional[str]:
        if not self._s3_client:
            return key
        try:
            return self._s3_client.generate_presigned_url(
                "get_object",
                Params={"Bucket": settings.AWS_S3_BUCKET, "Key": key},
                ExpiresIn=expires_in,
            )
        except Exception as exc:
            logger.error("Failed to generate presigned URL: %s", exc)
            return None


storage_service = StorageService()
