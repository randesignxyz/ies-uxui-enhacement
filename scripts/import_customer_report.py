"""Import a legacy customer-report XLS or XLSX locally; never execute workbook code."""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

from import_customer_master import NS, excel_date, merge_customers


def _column_index(cell_ref):
    letters = re.sub(r"\d", "", cell_ref)
    index = 0
    for ch in letters:
        index = index * 26 + (ord(ch.upper()) - ord("A") + 1)
    return index - 1


def _read_xlsx_report(path):
    with ZipFile(path) as workbook:
        strings = []
        if "xl/sharedStrings.xml" in workbook.namelist():
            strings = [
                "".join(node.itertext())
                for node in ET.fromstring(workbook.read("xl/sharedStrings.xml")).findall("m:si", NS)
            ]
        rel_targets = {}
        if "xl/_rels/workbook.xml.rels" in workbook.namelist():
            for rel in ET.fromstring(workbook.read("xl/_rels/workbook.xml.rels")):
                rel_targets[rel.attrib.get("Id", "")] = rel.attrib.get("Target", "").lstrip("/")
        sheet_paths = []
        if "xl/workbook.xml" in workbook.namelist():
            wb_xml = ET.fromstring(workbook.read("xl/workbook.xml"))
            for sheet_node in wb_xml.findall(".//m:sheet", NS):
                rid = next((v for k, v in sheet_node.attrib.items() if k.endswith("}id") or k == "id"), "")
                target = rel_targets.get(rid, "")
                if target:
                    sheet_paths.append(target if target.startswith("xl/") else f"xl/{target}")
        if not sheet_paths:
            sheet_paths = sorted(name for name in workbook.namelist() if re.fullmatch(r"xl/worksheets/sheet\d+\.xml", name))

        rows = []
        date_headers = {"Opening Date", "Closed Date"}
        for sheet_path in sheet_paths:
            if sheet_path not in workbook.namelist():
                continue
            sheet_xml = ET.fromstring(workbook.read(sheet_path))
            sheet_rows = sheet_xml.findall("m:sheetData/m:row", NS)
            if not sheet_rows:
                continue

            def parse_row(row_node):
                parsed = {}
                for cell in row_node.findall("m:c", NS):
                    if cell.find("m:f", NS) is not None:
                        raise ValueError("Formula cells require review before import")
                    cell_type = cell.attrib.get("t", "")
                    if cell_type == "e":
                        raise ValueError("Report contains an Excel cell error")
                    value_node = cell.find("m:v", NS)
                    raw = value_node.text if value_node is not None else ""
                    if cell_type == "s" and raw != "":
                        val = strings[int(raw)].strip()
                    elif cell_type == "inlineStr":
                        val = "".join(cell.find("m:is", NS).itertext()).strip()
                    elif cell_type == "b":
                        val = "TRUE" if raw == "1" else "FALSE"
                    elif raw != "" and re.fullmatch(r"-?\d+(?:\.\d+)?", raw):
                        num = float(raw)
                        val = int(num) if num.is_integer() else num
                    else:
                        val = str(raw).strip()
                    parsed[_column_index(cell.attrib["r"])] = val
                return parsed

            header_map = {col: str(val).strip() for col, val in parse_row(sheet_rows[0]).items() if str(val).strip()}
            headers = set(header_map.values())
            if "Customer Code" not in headers:
                continue
            if not {"Business Name", "Account", "Billing/Shipping Address"}.issubset(headers):
                raise ValueError("Customer report is missing required columns")
            for row_node in sheet_rows[1:]:
                raw_cells = parse_row(row_node)
                row = {}
                for col_idx, header in header_map.items():
                    value = raw_cells.get(col_idx, "")
                    if header in date_headers and isinstance(value, (int, float)):
                        value = excel_date(str(value))
                    row[header] = value
                code = str(row.get("Customer Code", "")).strip()
                if not code:
                    continue
                if not re.fullmatch(r"(?:C|L|SD|P)\d+", code):
                    raise ValueError(f"Unexpected customer code format: {code}")
                if row.get("Account") not in ("Billing", "Shipping"):
                    raise ValueError(f"Unexpected address account type: {row.get('Account')}")
                row["Customer Code"] = code
                rows.append(row)
        if not rows:
            raise ValueError("No customer rows found")
        return rows


def read_report(path):
    if path.suffix.lower() == ".xlsx":
        return _read_xlsx_report(path)
    try:
        import xlrd
    except ImportError as error:
        raise SystemExit("This local reader requires xlrd 2.0.2 for .xls files. Install it in your local Python environment.") from error
    workbook = xlrd.open_workbook(path, formatting_info=True, on_demand=True)
    try:
        rows = []
        for sheet in workbook.sheets():
            if not sheet.nrows:
                continue
            headers = [str(value).strip() for value in sheet.row_values(0)]
            if "Customer Code" not in headers:
                continue
            required = {"Business Name", "Account", "Billing/Shipping Address"}
            if not required.issubset(headers):
                raise ValueError("Customer report is missing required columns")
            for index in range(1, sheet.nrows):
                row = {}
                for column, header in enumerate(headers):
                    cell = sheet.cell(index, column)
                    if cell.ctype in (xlrd.XL_CELL_EMPTY, xlrd.XL_CELL_BLANK):
                        value = ""
                    elif cell.ctype == xlrd.XL_CELL_DATE:
                        value = xlrd.xldate_as_datetime(cell.value, workbook.datemode).date().isoformat()
                    elif cell.ctype == xlrd.XL_CELL_NUMBER:
                        value = int(cell.value) if cell.value.is_integer() else cell.value
                    elif cell.ctype == xlrd.XL_CELL_ERROR:
                        raise ValueError("Report contains an Excel cell error")
                    else:
                        value = str(cell.value).strip()
                    row[header] = value
                code = str(row.get("Customer Code", "")).strip()
                if not code:
                    continue
                if not re.fullmatch(r"(?:C|L|SD|P)\d+", code):
                    raise ValueError("Unexpected customer code format")
                if row["Account"] not in ("Billing", "Shipping"):
                    raise ValueError("Unexpected address account type")
                row["Customer Code"] = code
                rows.append(row)
        if not rows:
            raise ValueError("No customer rows found")
        return rows
    finally:
        workbook.release_resources()


def convert_report(rows):
    groups = defaultdict(list)
    for row in rows:
        groups[row["Customer Code"]].append(row)
    result = []
    for code, records in groups.items():
        primary = next((row for row in records if row["Account"] == "Billing"), records[0])
        fields = dict(primary)
        fields["Payment Terms"] = primary.get("Payment Terms", primary.get("Payment Term", ""))
        fields["VAT Invoice"] = primary.get("VAT", "")
        credit = primary.get("Credit Limit", "")
        if isinstance(credit, str) and re.fullmatch(r"[+-]?[\d,]+(?:\.\d+)?", credit):
            fields["Credit Limit"] = float(credit.replace(",", ""))
        addresses = []
        for row in records:
            address_fields = ["Account", "Billing/Shipping Address", "Contact Name", "Contact Name (KH)", "Phone1", "Phone2", "Phone3", "Mapping Coordinate", "House No", "Street No", "Street Name", "Village", "Commune", "District", "Province", "Province Code", "Region", "Hotspot", "Direction", "VAT", "Address Status"]
            address = {key: row.get(key, "") for key in address_fields}
            address["VAT Invoice"] = row.get("VAT", "")
            prefix = re.match(r"^([BS]\d+)\s*-", str(address["Billing/Shipping Address"]))
            if prefix:
                address["Address ID"] = f"{code}-{prefix[1]}"
            addresses.append(address)
        result.append({
            "id": code, "name": primary.get("Business Name", ""), "alternate": primary.get("Business Name (KH)", ""),
            "type": primary.get("Customer Type", ""), "region": primary.get("Region", ""),
            "salesperson": primary.get("Salesperson Name", ""), "channel": primary.get("Main Channel", ""),
            "outlet": primary.get("Outlet Type", ""), "status": primary.get("Status", ""),
            "privateLocal": True, "fields": fields, "addresses": addresses,
        })
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("workbook", type=Path)
    parser.add_argument("--output", type=Path, default=Path(".local-data/customer-master.json"))
    args = parser.parse_args()
    incoming = convert_report(read_report(args.workbook))
    existing = json.loads(args.output.read_text()) if args.output.exists() else []
    merged = merge_customers(existing, incoming)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    if args.output.parent.name == ".local-data":
        args.output.parent.chmod(0o700)
    args.output.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n")
    args.output.chmod(0o600)
    print(json.dumps({"new_customers": sum(customer["id"] not in {row["id"] for row in existing} for customer in incoming), "imported_address_rows": sum(len(customer["addresses"]) for customer in incoming), "total_local_customers": len(merged), "total_local_addresses": sum(len(customer["addresses"]) for customer in merged)}))
