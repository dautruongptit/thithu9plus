"""Check the collected admission data. Usage: python kiem_tra.py  (standard library only)."""
import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlparse

HERE = Path(__file__).resolve().parent
SCHOOL_COLUMNS = ("ma_truong,ten_truong,ten_viet_tat,ma_truong_goc,co_so,loai_hinh,co_quan_quan_ly,"
                  "tinh_thanh,dia_chi,website,nguon_ma_truong,ghi_chu").split(",")
SCORE_COLUMNS = ("ma_truong,co_so,ma_nganh,ten_nganh,phuong_thuc,thang_diem,doi_tuong,nam,diem_chuan,"
                 "to_hop,chi_tieu,diem_san,nguon_url,ghi_chu").split(",")
# None: the school's own scale
SCALES = {"THPT": 30, "THPT40": 40, "TSA": 100, "HSA": 150, "VACT": 1200,
          "HOCBA": None, "SPT": None, "VSAT": None, "TONGHOP": None, "KHAC": None}
YEARS = {"2023", "2024", "2025", "2026"}
TYPES = {"Công lập", "Tư thục", "Vốn đầu tư nước ngoài"}
PROVINCES = set((
    "Hà Nội|Hải Phòng|Quảng Ninh|Bắc Ninh|Ninh Bình|Hưng Yên|Phú Thọ|Thái Nguyên|Lào Cai|Tuyên Quang|Lạng Sơn|"
    "Cao Bằng|Lai Châu|Điện Biên|Sơn La|Thanh Hóa|Nghệ An|Hà Tĩnh|Quảng Trị|Huế|Đà Nẵng|Quảng Ngãi|Gia Lai|"
    "Khánh Hòa|Lâm Đồng|Đắk Lắk|TP. Hồ Chí Minh|Đồng Nai|Tây Ninh|Cần Thơ|Vĩnh Long|Đồng Tháp|Cà Mau|An Giang"
).split("|"))
# Sites that republish other people's numbers: fine for finding a link, never as the source.
NOT_A_SOURCE = ("tuyensinh247.com", "hocmai.vn", "tuyensinhso.vn", "thuvienphapluat.vn", "luatminhkhue.vn",
                "facebook.com", "vietjack.com", "toppy.vn", "zunia.vn", "wikipedia.org")
# Mainstream newspapers: allowed for a score row only when the school's own pages cannot be had (the user's
# decision of 2026-12-31), and only when ghi_chu starts with PRESS_LABEL so the row can be told apart.
PRESS = ("vnexpress.net", "vietnamnet.vn", "tuoitre.vn", "thanhnien.vn", "dantri.com.vn", "giaoducthoidai.vn",
         "nld.com.vn", "sggp.org.vn", "tienphong.vn", "laodong.vn", "vtv.vn", "vov.vn", "baochinhphu.vn")
PRESS_LABEL = "Nguồn báo chí"

errors, warnings = [], []


def read(path, columns):
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != columns:
            errors.append(f"{path.name}: header must be {','.join(columns)}")
            return []
        rows = []
        for number, row in enumerate(reader, 2):
            if None in row or any(v is None for v in row.values()):
                errors.append(f"{path.name}:{number}: wrong number of columns (quote values that contain commas)")
                continue
            rows.append((number, {k: v.strip() for k, v in row.items()}))
        return rows


def on(url, domains):
    host = (urlparse(url).hostname or "").lower()
    return any(host == d or host.endswith("." + d) for d in domains)


def bad_source(url):
    return not url.startswith("http") or not urlparse(url).hostname or on(url, NOT_A_SOURCE)


def number(text):
    try:
        return float(text)
    except ValueError:
        return None


schools = read(HERE / "truong.csv", SCHOOL_COLUMNS) if (HERE / "truong.csv").exists() else []
campuses = defaultdict(set)
for line, s in schools:
    at = f"truong.csv:{line} {s['ma_truong']}"
    if not s["ma_truong"] or not s["ten_truong"] or not s["co_so"]:
        errors.append(f"{at}: ma_truong, ten_truong and co_so are required")
    if s["co_so"] in campuses[s["ma_truong"]]:
        errors.append(f"{at}: campus '{s['co_so']}' listed twice")
    campuses[s["ma_truong"]].add(s["co_so"])
    if s["tinh_thanh"] not in PROVINCES:
        errors.append(f"{at}: province '{s['tinh_thanh']}' is not one of the 34")
    # left empty until a source for it is found
    if s["loai_hinh"] and s["loai_hinh"] not in TYPES:
        errors.append(f"{at}: loai_hinh must be empty or one of {sorted(TYPES)}")
    if bad_source(s["nguon_ma_truong"]) or on(s["nguon_ma_truong"], PRESS):
        errors.append(f"{at}: nguon_ma_truong is missing or is not an official source")
for line, s in schools:
    if s["ma_truong_goc"] not in campuses:
        errors.append(f"truong.csv:{line} {s['ma_truong']}: ma_truong_goc '{s['ma_truong_goc']}' is not listed")

summary = []
for path in sorted((HERE / "diem").glob("*.csv")):
    code, seen, per_year, history = path.stem, {}, Counter(), defaultdict(dict)
    for line, r in read(path, SCORE_COLUMNS):
        at = f"diem/{path.name}:{line} {r['ma_nganh']}"
        if r["ma_truong"] != code:
            errors.append(f"{at}: ma_truong '{r['ma_truong']}' differs from the file name")
        if r["co_so"] not in campuses.get(code, ()):
            errors.append(f"{at}: campus '{r['co_so']}' of {code} is not in truong.csv")
        if not r["ten_nganh"] or (not r["ma_nganh"] and "Nguồn không ghi mã" not in r["ghi_chu"]):
            errors.append(f"{at}: ma_nganh and ten_nganh are required")
        if r["nam"] not in YEARS:
            errors.append(f"{at}: nam must be 2023-2026")
        if r["phuong_thuc"] not in SCALES:
            errors.append(f"{at}: unknown phuong_thuc '{r['phuong_thuc']}'")
        score, scale = number(r["diem_chuan"]), number(r["thang_diem"])
        if score is None or scale is None or not 0 < score <= scale:
            errors.append(f"{at}: diem_chuan '{r['diem_chuan']}' must be a number within thang_diem '{r['thang_diem']}'")
        elif SCALES.get(r["phuong_thuc"]) not in (None, scale):
            errors.append(f"{at}: {r['phuong_thuc']} is out of {SCALES[r['phuong_thuc']]}, not {r['thang_diem']}")
        if bad_source(r["nguon_url"]):
            errors.append(f"{at}: nguon_url is missing or is not an official source")
        elif on(r["nguon_url"], PRESS) and not r["ghi_chu"].startswith(PRESS_LABEL):
            errors.append(f"{at}: a press source needs ghi_chu starting with '{PRESS_LABEL}'")
        key = (r["co_so"], r["ma_nganh"] or r["ten_nganh"], r["phuong_thuc"], r["doi_tuong"])
        # a school may publish one score per group of combinations: then each row names its own combinations
        combos = [c.strip() for c in r["to_hop"].split(";") if c.strip()]
        if len(set(combos)) != len(combos):
            errors.append(f"{at}: to_hop '{r['to_hop']}' repeats a combination")
        # two programmes may share a code in one year: the printed name tells them apart
        if any(k[:len(key) + 1] == key + (r["nam"],) and k[-1] != r["ten_nganh"] for k in seen):
            warnings.append(f"{at}: code shared by programmes with different names in {r['nam']}, check")
        same = key + (r["nam"], r["ten_nganh"])
        earlier = seen.get(same)
        if earlier is None:
            seen[same] = set(combos)
        elif not combos or not earlier:
            errors.append(f"{at}: the same major, method, campus and year appears twice, and a row has no to_hop")
        elif earlier & set(combos):
            errors.append(f"{at}: combination {';'.join(sorted(earlier & set(combos)))} is on two rows of the same year")
        else:
            earlier |= set(combos)
        per_year[r["nam"]] += 1
        if score is not None and scale:
            # with several scores in a year the highest stands for that year
            history[key][r["nam"]] = max(score / scale, history[key].get(r["nam"], 0))
            floor = number(r["diem_san"])
            if floor is not None and score < floor:
                warnings.append(f"{at}: score below the floor score, check")
    for key, years in history.items():
        for year in sorted(years):
            before = str(int(year) - 1)
            if before in years and abs(years[year] - years[before]) > 0.1:
                warnings.append(f"diem/{path.name} {key[1]}: moves more than a tenth of the scale {before}->{year}, check")
    summary.append(f"{code}: {len(history)} majors, " + ", ".join(f"{y}: {n}" for y, n in sorted(per_year.items())))

print(f"{len(campuses)} school codes, {len(schools)} campuses, {len(summary)} score files")
print(*summary, sep="\n")
print(f"\n{len(warnings)} warnings (look at each one against the source)", *warnings[:40], sep="\n")
print(f"\n{len(errors)} errors", *errors[:60], sep="\n")
sys.exit(1 if errors else 0)
