import json
import sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

book = Workbook()
book.remove(book.active)
for title, records in json.load(sys.stdin).items():
    sheet = book.create_sheet(title)
    sheet.append(["Role / ID", "Account", "Password"])
    for cell in sheet[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="10273F")
    for row in records:
        sheet.append(row)
        for cell in sheet[sheet.max_row]:
            cell.data_type = "s"
    sheet.freeze_panes = "A2"
    sheet.auto_filter.ref = sheet.dimensions
    for column, width in zip("ABC", (18, 42, 36)):
        sheet.column_dimensions[column].width = width
with open(sys.argv[1], "xb") as output:
    book.save(output)
