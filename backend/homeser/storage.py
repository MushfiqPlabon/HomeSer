import cloudinary
import cloudinary.uploader
from django.core.files.storage import Storage


class CloudinaryMediaStorage(Storage):
    """Minimal Django 5+/6+ Storage backend delegating uploads to the official Cloudinary SDK."""

    def _save(self, name: str, content) -> str:
        result = cloudinary.uploader.upload(content, public_id=name.rsplit(".", 1)[0])
        return result["secure_url"]

    def exists(self, name: str) -> bool:
        return False

    def url(self, name: str) -> str:
        if name.startswith(("http://", "https://")):
            return name
        return cloudinary.CloudinaryImage(name).build_url(secure=True)
