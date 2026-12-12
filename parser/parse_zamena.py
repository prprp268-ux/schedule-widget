#!/usr/bin/env python3
"""Превращает PDF «Лист замен занятий» (pk.brest.by/zamena.pdf) в JSON.

Таблица в PDF устроена так (10 колонок):
  Группа | Урок | п/г | Предмет | Преподаватель | Каб.  ||  п/г | Предмет | Преподаватель | Каб.
                 \\_________ «Снято занятие» _________/    \\_______ «Назначено занятие» _______/

Каждая строка = одна замена: что сняли (removed) и/или что поставили (added).
Любая из сторон может быть пустой: только removed = пара отменена,
только added = добавлена новая пара.

Запуск:
  python parse_zamena.py --url https://pk.brest.by/zamena.pdf --out data/zamena.json
  python parse_zamena.py --file zamena.pdf --out data/zamena.json
"""
import argparse
import io
import json
import re
import sys

import pdfplumber
import requests

# В PDF встречаются латинские буквы, похожие на кириллические (T, A, C, O ...).
LATIN_TO_CYR = str.maketrans(
    {"A": "А", "B": "В", "C": "С", "E": "Е", "H": "Н", "K": "К",
     "M": "М", "O": "О", "P": "Р", "T": "Т", "X": "Х", "Y": "У"}
)

TABLE_SETTINGS = {
    "vertical_strategy": "lines",
    "horizontal_strategy": "lines",
    "snap_tolerance": 3,
    "join_tolerance": 3,
    "intersection_tolerance": 5,
}


def clean(cell):
    return re.sub(r"\s+", " ", cell or "").strip()


def normalize_group(raw):
    """'.21T' -> '21Т' (убираем мусорный префикс, латиницу меняем на кириллицу)."""
    g = clean(raw)
    g = re.sub(r"^[^0-9A-Za-zА-Яа-яЁё]+", "", g)
    return g.upper().translate(LATIN_TO_CYR)


def make_side(sg, subject, teacher, room):
    if not subject:
        return None
    return {
        "sg": int(sg) if sg.isdigit() else 0,
        "subject": subject,
        "teacher": teacher,
        "room": room,
    }


def parse_row(row):
    cells = [clean(c) for c in row]
    if len(cells) < 10:
        return None
    group = normalize_group(cells[0])
    lesson = cells[1]
    if not re.fullmatch(r"\d{1,2}", lesson) or not re.search(r"\d", group):
        return None  # шапка таблицы или мусор
    removed = make_side(*cells[2:6])
    added = make_side(*cells[6:10])
    if not removed and not added:
        return None
    return {"group": group, "n": int(lesson), "removed": removed, "added": added}


def find_date(text):
    m = re.search(r"на\s+(\d{1,2})\.(\d{1,2})\.(\d{4})", text)
    if not m:
        return None
    d, mo, y = m.groups()
    return f"{y}-{int(mo):02d}-{int(d):02d}"


def parse_pdf(data):
    date = None
    entries = []
    skipped = 0
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        for page in pdf.pages:
            if date is None:
                date = find_date(page.extract_text() or "")
            for table in page.extract_tables(TABLE_SETTINGS):
                for row in table:
                    entry = parse_row(row)
                    if entry:
                        entries.append(entry)
                    else:
                        skipped += 1
    return date, entries, skipped


def main():
    ap = argparse.ArgumentParser()
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument("--url")
    src.add_argument("--file")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    if args.url:
        resp = requests.get(args.url, timeout=60)
        resp.raise_for_status()
        data = resp.content
    else:
        with open(args.file, "rb") as f:
            data = f.read()

    date, entries, skipped = parse_pdf(data)
    print(f"дата листа: {date}, замен: {len(entries)}, пропущено строк: {skipped}")

    # Если разбор не удался, падаем, чтобы не затереть старый (рабочий) JSON.
    if not date:
        sys.exit("ОШИБКА: не нашёл дату в PDF ('на ДД.ММ.ГГГГ')")
    if not entries:
        sys.exit("ОШИБКА: не нашёл ни одной строки таблицы замен")

    result = {"date": date, "entries": entries}
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
