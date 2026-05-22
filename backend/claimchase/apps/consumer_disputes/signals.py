"""
Signals for consumer disputes app.
Handles R2 file cleanup on document deletion.
"""
import logging
from django.db.models.signals import pre_delete
from django.dispatch import receiver
from .models import DisputeDocument

logger = logging.getLogger(__name__)


@receiver(pre_delete, sender=DisputeDocument)
def delete_document_from_r2(sender, instance, **kwargs):
    """Delete the file from R2 when DisputeDocument is deleted."""
    if instance.file:
        try:
            storage = instance.file.storage
            name = instance.file.name
            if storage.exists(name):
                storage.delete(name)
                logger.info(f"Deleted R2 file: {name}")
        except Exception as e:
            logger.error(f"Failed to delete R2 file for DisputeDocument {instance.pk}: {e}")
