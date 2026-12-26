import json
import sys
from openpyxl import load_workbook

workbook = load_workbook(sys.argv[1], read_only=True, data_only=True)
rows = workbook.active.values
headers = [str(value).strip().lower() for value in next(rows)]
fields = ["name", "year", "roll.no", "address location", "bus no", "gmail account", "password", "dep"]
columns = [headers.index(field) for field in fields]
data = []
for number, row in enumerate(rows, 2):
    if not any(row):
        continue
    values = [row[index] for index in columns]
    if any(value is None or not str(value).strip() for value in values):
        sys.exit(f"Missing student field on row {number}")
    data.append([str(value) for value in values])
workbook.close()
json.dump(data, sys.stdout)
