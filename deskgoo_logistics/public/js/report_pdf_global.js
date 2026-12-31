// ============================================================
// report_pdf_global.js  —  for the deskgoo_logistics app
// ============================================================

$(document).on("app_ready", function () {
        frappe.router.on("change", function () {
                setTimeout(maybe_add_pdf_button, 700);
        });
});

$(document).ready(function () {
        setTimeout(maybe_add_pdf_button, 1500);
});

function maybe_add_pdf_button() {
        try {
                let route = frappe.get_route();
                if (!route || route[0] !== "query-report") return;
                if (!frappe.query_report || !frappe.query_report.page) return;

                let page = frappe.query_report.page;

                if (page.inner_toolbar && page.inner_toolbar.find(".btn-universal-pdf-download").length) {
                        return;
                }

                let btn = page.add_inner_button(__("Download PDF"), function () {
                        generate_grouped_pdf(frappe.query_report);
                });
                btn.addClass("btn-primary btn-universal-pdf-download");
        } catch (e) {
                console.error("PDF button injection failed:", e);
        }
}

function generate_grouped_pdf(report) {
        let columns = report.columns;
        let data = report.data;

        if (!data || !data.length) {
                frappe.msgprint(__("Please apply filters and let the report load before downloading."));
                return;
        }

        const RECORDS_PER_GROUP = 7;

        function esc(val) {
                if (val === undefined || val === null) return "";
                return frappe.utils.escape_html(String(val));
        }
        function cell_value(val) {
                if (val === undefined || val === null) return "";
                let str = String(val);
                if (/<[a-z][\s\S]*>/i.test(str)) {
                        return str;
                }
                return esc(str);
        }
        function label(c) {
                return c.label || c.fieldname || "";
        }

        let sn_col = columns.find((c) => (c.fieldname || "").toLowerCase() === "sn");
        let field_cols = columns.filter((c) => c !== sn_col);

        // Only Allowance Report gets the Grand Total table and signature block
        let is_allowance_report = (report.report_name || "") === "Allowance Report";

        // Remove Frappe's injected "Total" row, without assuming any specific fieldname
        if (is_allowance_report) {
                let first_fn = columns[0] && columns[0].fieldname;
                if (data.length && first_fn) {
                        let last = data[data.length - 1];
                        let last_val = last ? last[first_fn] : undefined;
                        if (last_val !== undefined && last_val !== null && String(last_val).trim() === __("Total")) {
                                data = data.slice(0, -1);
                        }
                }
        }
        let money_cols_g = columns.filter((c) => c.fieldtype === "Currency");
        function fmt_money(n) {
                return Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
        let grand_html = "";
        if (is_allowance_report && money_cols_g.length) {
                let rows_html = money_cols_g
                        .map(function (c) {
                                let sum = data.reduce((a, r) => a + (parseFloat(r[c.fieldname]) || 0), 0);
                                return "<tr><td class=\"row-label\">" + esc(label(c)) + "</td><td><b>" + fmt_money(sum) + "</b></td></tr>";
                        })
                        .join("");
                grand_html =
                        '<div class="grand-title">Grand Total</div>' +
                        '<table class="grand"><tr><th class="row-label">Field</th><th>Amount</th></tr>' +
                        rows_html +
                        "</table>";
        }

        let signature_html = `
                <div class="signatures">
                        <div class="sig-box"><div class="sig-line"></div><div class="sig-label">Cashier</div></div>
                        <div class="sig-box"><div class="sig-line"></div><div class="sig-label">Prepared By</div></div>
                        <div class="sig-box"><div class="sig-line"></div><div class="sig-label">Department Head</div></div>
                </div>`;

        function fmt_cell(row, c) {
                let v = row[c.fieldname];
                if (c.fieldtype === "Date" && v) {
                        try {
                                let h = frappe.format(v, c, {}, row);
                                if (h && String(h).trim()) return h;
                        } catch (e) {}
                }
                return cell_value(v);
        }

        let groups = [];
        for (let i = 0; i < data.length; i += RECORDS_PER_GROUP) {
                groups.push(data.slice(i, i + RECORDS_PER_GROUP));
        }
        if (groups.length === 0) groups = [[]];

        let sections_html = groups
                .map(function (records, idx) {
                        let header_cells = records
                                .map(function (row, i) {
                                        let header_val = sn_col ? row[sn_col.fieldname] : idx * RECORDS_PER_GROUP + i + 1;
                                        return `<th>${cell_value(header_val)}</th>`;
                                })
                                .join("");

                        let body_rows = field_cols
                                .map(function (c) {
                                        let row_cells = records
                                                .map(function (row) {
                                                        return `<td>${fmt_cell(row, c)}</td>`;
                                                })
                                                .join("");
                                        return `<tr><th class="row-label">${esc(label(c))}</th>${row_cells}</tr>`;
                                })
                                .join("");

                        let start_n = idx * RECORDS_PER_GROUP + 1;
                        let end_n = idx * RECORDS_PER_GROUP + records.length;

                        return `
                                <div class="section">
                                        <h3>Records ${start_n} - ${end_n}</h3>
                                        <table>
                                                <thead><tr><th class="row-label">SN</th>${header_cells}</tr></thead>
                                                <tbody>${body_rows}</tbody>
                                        </table>
                                </div>`;
                })
                .join("");

        let filters = report.get_values ? report.get_values() : {};
        let title = report.report_name || "Report";
        let date_range =
                filters.from_date && filters.to_date ? `${filters.from_date} to ${filters.to_date}` : "";

        let rec_rows = data.filter((r) => r.driver_name);
        let drivers = Array.from(new Set(rec_rows.map((r) => r.driver_name)));
        let driver_part = drivers.length === 1 ? drivers[0] : "All Drivers";

        let f_ = report.get_values ? report.get_values() : {};
        let d_from = f_.from_date;
        let d_to = f_.to_date;
        if (!d_from || !d_to) {
                let dates = rec_rows.map((r) => r.trip_date).filter(Boolean).sort();
                d_from = d_from || dates[0];
                d_to = d_to || dates[dates.length - 1];
        }
        let m_from = d_from ? moment(d_from).format("MMM YYYY") : "";
        let m_to = d_to ? moment(d_to).format("MMM YYYY") : "";
        let month_part = m_from && m_to && m_from !== m_to ? m_from + " to " + m_to : m_from || m_to;

        let file_title = (driver_part + (month_part ? " - " + month_part : "")).replace(/[\\/:*?"<>|]/g, "");

        let html = `
        <html><head><title>${esc(file_title)}</title>
        <style>
                @page { size: A3 landscape; margin: 10mm; }
                body { font-family: Arial, sans-serif; font-size: 10px; color: #222; }
                h1 { text-align: center; font-size: 22px; margin-bottom: 2px; }
                .date-range { text-align: center; color: #555; margin-bottom: 14px; font-size: 12px; }
                .section { break-after: auto; page-break-after: auto; margin-bottom: 14px; }
                h3 { break-after: avoid; page-break-after: avoid; font-size: 12px; border-bottom: 1px solid #333; padding-bottom: 4px; margin-bottom: 8px; color: #444; }
                table { border-collapse: collapse; width: 100%; table-layout: fixed; }
                th, td { border: 1px solid #999; padding: 3px 6px; word-wrap: break-word; text-align: center; }
                th.row-label, td.row-label { text-align: left; background: #f7f7f7; font-weight: bold; width: 160px; }
                thead th { background: #f0f0f0; font-weight: bold; }
                tr { break-inside: avoid; page-break-inside: avoid; }
                tbody tr:nth-child(even) { background: #fafafa; }
                .grand-title { text-align: right; font-size: 16px; font-weight: bold; margin: 20px 0 4px 0; }
                table.grand { width: 60%; margin: 0 0 0 auto; break-inside: avoid; page-break-inside: avoid; font-size: 15px; }
                table.grand th { font-size: 14px; padding: 8px 10px; }
                table.grand td { padding: 8px 10px; font-size: 15px; }
                table.grand tr:last-child td { background: #fff3c4; font-size: 17px; }
                .signatures { display: flex; justify-content: space-between; margin-top: 40px; break-inside: avoid; page-break-inside: avoid; }
                .sig-box { width: 28%; text-align: center; }
                .sig-line { border-bottom: 1px dotted #333; height: 40px; }
                .sig-label { margin-top: 6px; font-size: 12px; font-weight: bold; }
        </style></head>
        <body>
                <h1>${esc(title)}</h1>
                <div class="date-range">${esc(date_range)}</div>
                ${sections_html}
                ${grand_html}
                ${signature_html}
        </body></html>`;

        let w = window.open("", "_blank");
        w.document.write(html);
        w.document.close();

        setTimeout(function () {
                w.focus();
                w.print();
        }, 500);
}
