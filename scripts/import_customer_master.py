"""Read a local XLSX master list without executing formulas or following links."""
import argparse
from collections import defaultdict
from datetime import datetime, timedelta
from decimal import Decimal
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def read_rows(path):
    with ZipFile(path) as workbook:
        strings = []
        if "xl/sharedStrings.xml" in workbook.namelist():
            strings = ["".join(node.itertext()) for node in ET.fromstring(workbook.read("xl/sharedStrings.xml")).findall("m:si", NS)]
        sheet = ET.fromstring(workbook.read("xl/worksheets/sheet1.xml"))
        rows = []
        for row in sheet.findall("m:sheetData/m:row", NS):
            values = {}
            for cell in row.findall("m:c", NS):
                if cell.find("m:f", NS) is not None:
                    raise ValueError("Formula cells require review before import")
                value = cell.find("m:v", NS)
                value = value.text if value is not None else ""
                if cell.attrib.get("t") == "s" and value:
                    value = strings[int(value)]
                elif cell.attrib.get("t") == "inlineStr":
                    value = "".join(cell.find("m:is", NS).itertext())
                values[re.sub(r"\d", "", cell.attrib["r"])] = (value or "").strip()
            if re.fullmatch(r"(?:C|L|SD)\d+", values.get("B", "")):
                rows.append(values)
        return rows


def excel_date(value):
    if not value:
        return ""
    try:
        return (datetime(1899, 12, 30) + timedelta(days=float(value))).date().isoformat()
    except ValueError:
        return value


def unique_phones(values):
    result, seen = [], set()
    for value in values:
        key = re.sub(r"\D", "", value)
        if key and key not in seen:
            seen.add(key)
            result.append(value)
    return ", ".join(result)


def merge_customers(existing, incoming):
    """Refresh supplied fields and addresses without discarding other imports."""
    records = {customer["id"]: customer for customer in existing}
    for customer in incoming:
        previous = records.get(customer["id"])
        if previous is None:
            records[customer["id"]] = customer
            continue
        def address_key(address):
            return (address.get("Account", ""), address.get("Billing/Shipping Address", ""))
        addresses = {address_key(address): address for address in previous["addresses"]}
        for address in customer["addresses"]:
            key = address_key(address)
            addresses[key] = {**addresses.get(key, {}), **address}
        records[customer["id"]] = {
            **previous, **customer,
            "fields": {**previous["fields"], **customer["fields"]},
            "addresses": list(addresses.values()),
        }
    return list(records.values())


def convert(rows):
    groups = defaultdict(list)
    for row in rows:
        groups[row["B"]].append(row)
    customers = []
    for code, records in groups.items():
        billing = [row for row in records if row.get("J") == "Billing"]
        primary = next((row for row in billing if row.get("AT") == "Active"), (billing or records)[0])
        def get(column):
            return primary.get(column, "")
        fields = {
            "Customer Code": code, "Business Name": get("C"), "Business Name (KH)": get("D"),
            "Owner Name": get("F"), "Owner Name (KH)": get("E"),
            "Owner Phone": unique_phones([get("G"), get("H"), get("I")]),
            "Contact Name": get("P"), "Contact Name (KH)": get("O") if re.search(r"[\u1780-\u17ff]", get("O")) else "",
            "Phone1": get("Q"), "Phone2": get("R"), "Phone3": get("S"),
            "Region": get("AG"), "Opening Date": excel_date(get("AH")), "Outlet Type": get("AI"),
            "Main Channel": get("AJ"), "Sub Channel": get("AK"), "Section": get("AL"), "Sub-Section": get("AM"),
            "Salesperson Code": get("AN"), "Salesperson Name": get("AO"), "VAT": get("AP"), "VAT Invoice": get("AP"),
            "Payment Terms": get("AQ"), "Credit Limit": float(Decimal(get("AR"))) if get("AR") else "", "Price List": get("AS"),
            "Province": get("AB"), "District": get("AA"),
        }
        address_columns = {
            "Account": "J", "Suffix": "K", "Address ID": "L", "Billing/Shipping Address": "M",
            "Billing/Shipping Name": "N", "Location Contact Person": "O", "Contact Name": "P",
            "Phone1": "Q", "Phone2": "R", "Phone3": "S", "Mapping Coordinate": "T", "Distance from Factory": "U",
            "House No": "V", "Street No": "W", "Street Name": "X", "Village": "Y", "Commune": "Z",
            "District": "AA", "Province": "AB", "Hotspot": "AC", "Direction": "AD", "Country": "AE",
            "Province Code": "AF", "Region": "AG", "VAT": "AP", "VAT Invoice": "AP", "Address Status": "AT",
        }
        addresses = [{key: row.get(column, "") for key, column in address_columns.items()} for row in records]
        address_ids = [address["Address ID"] for address in addresses]
        if len(address_ids) != len(set(address_ids)):
            raise ValueError("Duplicate address IDs require review")
        customers.append({
            "id": code, "name": get("C"), "alternate": get("D"), "type": "", "region": get("AG"),
            "salesperson": get("AO"), "channel": get("AJ"), "outlet": get("AI"), "status": get("A"),
            "privateLocal": True, "fields": fields, "addresses": addresses,
        })
    return customers


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("workbook", type=Path)
    parser.add_argument("--output", type=Path, default=Path(".local-data/customer-master.json"))
    args = parser.parse_args()
    incoming = convert(read_rows(args.workbook))
    existing = json.loads(args.output.read_text()) if args.output.exists() else []
    customers = merge_customers(existing, incoming)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    if args.output.parent.name == '.local-data':
        args.output.parent.chmod(0o700)
    args.output.write_text(json.dumps(customers, ensure_ascii=False, indent=2) + "\n")
    args.output.chmod(0o600)
    print(json.dumps({"customers": len(customers), "addresses": sum(len(customer["addresses"]) for customer in customers)}))
