import frappe
from frappe.utils import getdate


def nepali_date(value, fmt="%Y-%m-%d"):
    """Convert an AD date (string or date object) to its Nepali (BS) equivalent.
    Usage in a Jinja print format: {{ nepali_date(doc.trip_date) }}
    """
    if not value:
        return ""
    try:
        from nepali_datetime import date as nepali_date_cls

        ad_date = getdate(value)
        bs_date = nepali_date_cls.from_datetime_date(ad_date)
        return bs_date.strftime(fmt)
    except Exception:
        frappe.log_error(frappe.get_traceback(), "Nepali date conversion failed")
        return ""
