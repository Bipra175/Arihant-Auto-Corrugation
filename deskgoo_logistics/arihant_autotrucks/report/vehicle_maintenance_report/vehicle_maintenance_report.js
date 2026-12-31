// Copyright (c) 2026, indra @Deskgoo and contributors

frappe.query_reports["Vehicle Maintenance Report"] = {

    filters: [

        {
            fieldname: "vehicle",
            label: __("Vehicle"),
            fieldtype: "Link",
            options: "Logistics Vehicle"
        },

        {
            fieldname: "from_date",
            label: __("From Date"),
            fieldtype: "Date"
        },

        {
            fieldname: "to_date",
            label: __("To Date"),
            fieldtype: "Date"
        },

        {
            fieldname: "status",
            label: __("Status"),
            fieldtype: "Select",
            options: "\nScheduled\nIn Progress\nCompleted\nCancelled"
        },

        {
            fieldname: "garage",
            label: __("Garage"),
            fieldtype: "Data"
        }

    ]

};
