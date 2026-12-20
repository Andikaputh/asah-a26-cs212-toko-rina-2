"""Bounded retry timing, including numeric and HTTP-date Retry-After."""
import random
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime


def retry_delay(attempt, header, maximum, now=None):
    minimum = 0.0
    if header:
        try:
            minimum = max(0.0, float(header))
        except (ValueError,TypeError):
            try:
                minimum = max(0.0, (parsedate_to_datetime(header) - (now or datetime.now(timezone.utc))).total_seconds())
            except (ValueError,TypeError,OverflowError):
                minimum = 0.0
    # Refuse to retry earlier than a Retry-After exceeding our wait policy.
    if minimum > maximum:
        return None
    return min(maximum, max(minimum, 0.25 * 2 ** attempt + random.uniform(0,0.2)))
