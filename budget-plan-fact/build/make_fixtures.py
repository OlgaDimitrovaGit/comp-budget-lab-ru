#!/usr/bin/env python3
"""
Writes the CSV fixtures that check-network.js uploads through the real file
input: one dataset (sample.csv with kopecks added, so decimals are exercised),
saved four ways.

  fixtures/comma-utf8.csv        "," separator, decimal point, UTF-8
  fixtures/excel-ru-cp1251.csv   ";" separator, decimal comma, Windows-1251
  fixtures/excel-ru-utf8bom.csv  ";" separator, decimal comma, UTF-8 with BOM
  fixtures/comma-quoted.csv      "," separator, quoted decimal comma with
                                 non-breaking-space thousands ("1 234 567,5")

All four must give identical totals on the page. Deterministic: no randomness.
"""
import csv
import io
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "fixtures")


def read_rows():
    with open(os.path.join(ROOT, "sample.csv"), encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.reader(fh))
    head, body = rows[0], rows[1:]
    for i, r in enumerate(body):
        # plan gets .25, fact and forecast get .5 kopecks; blanks stay blank
        r[3] = r[3] + ".25"
        for k in (4, 5):
            if r[k]:
                r[k] = r[k] + ".5"
    return head, body


def render(head, body, sep, fmt):
    lines = [sep.join(head)]
    for r in body:
        out = list(r)
        for k in (3, 4, 5):
            if out[k]:
                out[k] = fmt(out[k])
        lines.append(sep.join(out))
    return "\r\n".join(lines) + "\r\n"


def thousands(v, nbsp=" "):
    whole, frac = v.split(".")
    g = f"{int(whole):,}".replace(",", nbsp)
    return g + "," + frac


def main():
    os.makedirs(OUT, exist_ok=True)
    head, body = read_rows()
    files = {
        "comma-utf8.csv": render(head, body, ",", lambda v: v).encode("utf-8"),
        "excel-ru-cp1251.csv": render(head, body, ";", lambda v: v.replace(".", ",")).encode("cp1251"),
        "excel-ru-utf8bom.csv": render(head, body, ";", lambda v: thousands(v, " ")).encode("utf-8-sig"),
        "comma-quoted.csv": render(head, body, ",", lambda v: '"' + thousands(v) + '"').encode("utf-8"),
    }
    for name, data in files.items():
        with open(os.path.join(OUT, name), "wb") as fh:
            fh.write(data)
        print("wrote", os.path.join("build", "fixtures", name), len(data), "bytes")


if __name__ == "__main__":
    main()
