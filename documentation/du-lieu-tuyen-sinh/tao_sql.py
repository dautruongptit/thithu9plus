"""Writes the school service's data migration from the checked files.

da-kiem-tra.csv lists what was checked, one line per school and year. Only those rows are loaded, and only
while they are still the ones that were checked: a checked year that changed stops the run. Rows of a year
that is not listed yet are left out, so new years can be added to a file before they are checked.

    python -I tao_sql.py
"""
import csv
import hashlib
import pathlib
import sys

sys.stdout.reconfigure(encoding="utf-8")

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parents[1] / "api/services/school-service/src/main/resources/db/migration/R__admission_data.sql"
CHUNK = 200

COLUMNS = ["campus", "province", "major_code", "major_name", "method", "scale", "audience", "combos",
           "admission_year", "score", "quota", "floor_score", "source_url", "note"]


def text(value):
    if "\\" in value or "${" in value:  # MySQL reads a backslash as an escape, Flyway reads ${...}
        raise SystemExit(f"Ký tự không nạp được: {value!r}")
    return "'" + value.replace("'", "''") + "'"


def optional(value):
    return text(value) if value else "NULL"


def number(value):
    if not value:
        return "NULL"
    float(value)  # anything that is not a number stops here
    return value


def whole(value):
    if value and not value.isdigit():  # "1.200" would be stored as 1
        raise SystemExit(f"Chỉ tiêu không phải số nguyên: {value!r}")
    return value or "NULL"


def read(path):
    with open(path, encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def digest(rows):
    """The content of a set of rows, whatever order they are in and however they are quoted."""
    lines = sorted("\x1f".join(r.values()) for r in rows)
    return hashlib.sha256("\n".join(lines).encode("utf-8")).hexdigest()


def school_name(code, row):
    """A campus with its own admission code is listed by itself, so its name says which campus it is."""
    if row["ma_truong_goc"] not in ("", code) and row["co_so"] != "Trụ sở chính":
        return f"{row['ten_truong']} - {row['co_so']}"
    return row["ten_truong"]


def main():
    schools = {}
    for row in read(HERE / "truong.csv"):
        schools[(row["ma_truong"], row["co_so"])] = row

    sql = [
        "-- Written by documentation/du-lieu-tuyen-sinh/tao_sql.py from the checked files. Do not edit by hand.",
        "-- Flyway runs this file again whenever it changes.",
        "DELETE FROM admission_scores;",
    ]
    total = 0
    checked = {}
    for line in read(HERE / "da-kiem-tra.csv"):
        checked.setdefault(line["ma_truong"], {})[line["nam"]] = line
    waiting = []
    for code, years in checked.items():
        found = read(HERE / "diem" / f"{code}.csv")
        for year, line in years.items():
            same = [r for r in found if r["nam"] == year]
            if len(same) != int(line["so_dong"]) or digest(same) != line["sha256"]:
                raise SystemExit(f"{code} {year}: dòng đã đổi sau khi soát, hãy soát lại rồi mới nạp.")
        extra = sorted({r["nam"] for r in found} - set(years))
        if extra:
            waiting.append(f"{code} {'/'.join(extra)}")

        campuses = [row for (c, _), row in schools.items() if c == code]
        main_campus = next((r for r in campuses if r["co_so"] == "Trụ sở chính"), campuses[0])
        sql.append(
            "\nINSERT INTO schools (code, name, type, region, address, website)\n"
            f"SELECT {text(code)}, {text(school_name(code, main_campus))}, {optional(main_campus['loai_hinh'])}, "
            f"{optional(main_campus['tinh_thanh'])}, {optional(main_campus['dia_chi'])}, {optional(main_campus['website'])} FROM DUAL\n"
            f" WHERE NOT EXISTS (SELECT 1 FROM schools WHERE code = {text(code)})\n"
            f"   AND NOT EXISTS (SELECT 1 FROM retired_school_codes WHERE code = {text(code)});")

        rows = []
        for r in found:
            if r["nam"] not in years:
                continue
            if r["ma_truong"] != code:
                raise SystemExit(f"{code}: có dòng của trường {r['ma_truong']}")
            combos = ",".join(c.strip() for c in r["to_hop"].split(";") if c.strip())
            rows.append([text(r["co_so"]), optional(schools[(code, r["co_so"])]["tinh_thanh"]), text(r["ma_nganh"]),
                         text(r["ten_nganh"]), text(r["phuong_thuc"]), number(r["thang_diem"]), text(r["doi_tuong"]),
                         text(combos), number(r["nam"]), number(r["diem_chuan"]), whole(r["chi_tieu"]),
                         number(r["diem_san"]), text(r["nguon_url"]), optional(r["ghi_chu"])])
        total += len(rows)

        for start in range(0, len(rows), CHUNK):
            first, *rest = rows[start:start + CHUNK]
            picks = ["SELECT " + ", ".join(f"{value} AS {name}" for value, name in zip(first, COLUMNS))]
            picks += ["SELECT " + ", ".join(row) for row in rest]
            sql.append(
                f"\nINSERT INTO admission_scores (school_id, {', '.join(COLUMNS)})\n"
                f"SELECT s.id, {', '.join('t.' + c for c in COLUMNS)} FROM schools s, (\n "
                + "\n UNION ALL ".join(picks)
                + f"\n) t WHERE s.code = {text(code)};")

    OUT.write_text("\n".join(sql) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(checked)} trường, {total} dòng -> {OUT.name} ({OUT.stat().st_size // 1024} KB)")
    if waiting:
        print("Chưa soát, chưa nạp:", ", ".join(waiting))


if __name__ == "__main__":
    main()
