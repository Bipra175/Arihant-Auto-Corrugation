import frappe
from frappe import _

def execute(filters=None):
    filters = filters or {}

    columns = get_columns()

    conditions = ""
    values = {}

    if filters.get("vehicle"):
        conditions += " AND vm.vehicle = %(vehicle)s"
        values["vehicle"] = filters["vehicle"]

    if filters.get("from_date"):
        conditions += " AND vm.maintenance_date >= %(from_date)s"
        values["from_date"] = filters["from_date"]

    if filters.get("to_date"):
        conditions += " AND vm.maintenance_date <= %(to_date)s"
        values["to_date"] = filters["to_date"]

    if filters.get("status"):
        conditions += " AND vm.status = %(status)s"
        values["status"] = filters["status"]

    if filters.get("garage"):
        conditions += " AND vm.service_provider__garage_name = %(garage)s"
        values["garage"] = filters["garage"]

    data = frappe.db.sql(f"""
        SELECT
            vm.name,
            vm.vehicle,
            vm.maintenance_date,
            vm.service_provider__garage_name,
            vm.odometer_reading_km,

            IFNULL((
                SELECT SUM(vmi.amount)
                FROM `tabVehicle Maintenance Item` vmi
                WHERE vmi.parent = vm.name
            ),0) AS inside_cost,

            IFNULL((
                SELECT SUM(omd.amount)
                FROM `tabOutside Maintenance Detail` omd
                WHERE omd.parent = vm.name
            ),0) AS outside_cost,

            vm.total_cost,

            (
                SELECT COUNT(*)
                FROM `tabVehicle Maintenance Item` vmi
                WHERE vmi.parent = vm.name
            ) AS inside_items,

            (
                SELECT COUNT(*)
                FROM `tabOutside Maintenance Detail` omd
                WHERE omd.parent = vm.name
            ) AS outside_items,

            vm.next_service_date,
            vm.status,
            vm.description_of_work

        FROM `tabVehicle Maintenance` vm

        WHERE 1=1
        {conditions}

        ORDER BY
            vm.maintenance_date DESC,
            vm.vehicle
    """, values, as_dict=True)

    if data:
        total_row = {
            "name": "",
            "vehicle": "",
            "maintenance_date": None,
            "service_provider__garage_name": "Total",
            "odometer_reading_km": sum(d.get("odometer_reading_km") or 0 for d in data),
            "inside_cost": sum(d.get("inside_cost") or 0 for d in data),
            "outside_cost": sum(d.get("outside_cost") or 0 for d in data),
            "total_cost": sum(d.get("total_cost") or 0 for d in data),
            "inside_items": sum(d.get("inside_items") or 0 for d in data),
            "outside_items": sum(d.get("outside_items") or 0 for d in data),
            "next_service_date": None,
            "status": "",
            "description_of_work": "",
        }
        data.append(total_row)

    return columns, data


def get_columns():
    return [
        {
            "label": _("Maintenance ID"),
            "fieldname": "name",
            "fieldtype": "Link",
            "options": "Vehicle Maintenance",
            "width": 170,
        },
        {
            "label": _("Vehicle"),
            "fieldname": "vehicle",
            "fieldtype": "Link",
            "options": "Logistics Vehicle",
            "width": 150,
        },
        {
            "label": _("Maintenance Date"),
            "fieldname": "maintenance_date",
            "fieldtype": "Date",
            "width": 120,
        },
        {
            "label": _("Garage"),
            "fieldname": "service_provider__garage_name",
            "fieldtype": "Data",
            "width": 170,
        },
        {
            "label": _("Odometer (KM)"),
            "fieldname": "odometer_reading_km",
            "fieldtype": "Float",
            "width": 120,
        },
        {
            "label": _("Inside Maintenance"),
            "fieldname": "inside_cost",
            "fieldtype": "Currency",
            "width": 140,
        },
        {
            "label": _("Outside Maintenance"),
            "fieldname": "outside_cost",
            "fieldtype": "Currency",
            "width": 140,
        },
        {
            "label": _("Total Cost"),
            "fieldname": "total_cost",
            "fieldtype": "Currency",
            "width": 130,
        },
        {
            "label": _("Inside Items"),
            "fieldname": "inside_items",
            "fieldtype": "Int",
            "width": 110,
        },
        {
            "label": _("Outside Items"),
            "fieldname": "outside_items",
            "fieldtype": "Int",
            "width": 110,
        },
        {
            "label": _("Next Service"),
            "fieldname": "next_service_date",
            "fieldtype": "Date",
            "width": 120,
        },
        {
            "label": _("Status"),
            "fieldname": "status",
            "fieldtype": "Data",
            "width": 120,
        },
        {
            "label": _("Description"),
            "fieldname": "description_of_work",
            "fieldtype": "Small Text",
            "width": 250,
        },
    ]
