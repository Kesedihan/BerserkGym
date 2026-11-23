#!/usr/bin/env python3
"""Build compact competition benchmarks from an OpenPowerlifting IPF CSV zip."""

import argparse
import csv
import io
import json
import math
import re
import zipfile
from collections import defaultdict
from pathlib import Path


MIN_SAMPLE_SIZE = 100
PERCENTILES = (20, 50, 80, 95)
LIFTS = {
    "SQUAT": "Best3SquatKg",
    "BENCH": "Best3BenchKg",
    "DEADLIFT": "Best3DeadliftKg",
}


def parse_age(row):
    if row["Age"]:
        try:
            return float(row["Age"])
        except ValueError:
            pass

    for field in ("AgeClass", "BirthYearClass"):
        match = re.fullmatch(r"\s*(\d+)\s*-\s*(\d+)\s*", row[field] or "")
        if match:
            return (int(match.group(1)) + int(match.group(2))) / 2
    return None


def age_band(age):
    if age < 18:
        return None
    if age < 40:
        return "18-39"
    if age < 50:
        return "40-49"
    if age < 60:
        return "50-59"
    if age < 70:
        return "60-69"
    return "70+"


def percentile(sorted_values, percent):
    position = (len(sorted_values) - 1) * percent / 100
    lower = math.floor(position)
    upper = math.ceil(position)
    if lower == upper:
        return sorted_values[lower]
    fraction = position - lower
    return sorted_values[lower] + (sorted_values[upper] - sorted_values[lower]) * fraction


def source_revision(csv_name):
    match = re.search(r"-(\d{4}-\d{2}-\d{2})-([0-9a-f]{8,40})\.csv$", csv_name)
    return {
        "updated": match.group(1) if match else None,
        "revision": match.group(2) if match else None,
    }


def build_reference(input_zip):
    cohorts = defaultdict(lambda: {lift: [] for lift in LIFTS})
    with zipfile.ZipFile(input_zip) as archive:
        csv_name = next(name for name in archive.namelist() if name.lower().endswith(".csv"))
        with archive.open(csv_name) as source:
            reader = csv.DictReader(io.TextIOWrapper(source, encoding="utf-8-sig"))
            for row in reader:
                if row["Event"] != "SBD" or row["Equipment"] != "Raw" or row["Sex"] not in ("M", "F"):
                    continue
                try:
                    bodyweight = float(row["BodyweightKg"])
                    lifts = {key: float(row[column]) for key, column in LIFTS.items()}
                except (TypeError, ValueError):
                    continue
                age = parse_age(row)
                if age is None:
                    continue
                band = age_band(age)
                if band is None or bodyweight < 30 or min(lifts.values()) <= 0:
                    continue

                weight_bucket = min(150, int(bodyweight // 10) * 10)
                cohort = cohorts[(row["Sex"], band, weight_bucket)]
                for lift, weight in lifts.items():
                    cohort[lift].append(weight)

    rows = []
    for (sex, band, weight_bucket), values in sorted(cohorts.items()):
        sample_size = len(values["BENCH"])
        if sample_size < MIN_SAMPLE_SIZE:
            continue
        rows.append({
            "sex": sex,
            "ageBand": band,
            "bodyweightFromKg": weight_bucket,
            "sampleSize": sample_size,
            "thresholdsKg": {
                lift: [round(percentile(sorted(lift_values), p), 2) for p in PERCENTILES]
                for lift, lift_values in values.items()
            },
        })

    if not rows:
        raise ValueError(f"No cohorts met the minimum sample size of {MIN_SAMPLE_SIZE}")
    return {
        **source_revision(csv_name),
        "percentiles": list(PERCENTILES),
        "minimumSampleSize": MIN_SAMPLE_SIZE,
        "rows": rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input_zip", type=Path)
    parser.add_argument("output_json", type=Path)
    args = parser.parse_args()

    reference = build_reference(args.input_zip)
    args.output_json.parent.mkdir(parents=True, exist_ok=True)
    args.output_json.write_text(json.dumps(reference, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(reference['rows'])} cohorts from revision {reference['revision']}")


if __name__ == "__main__":
    main()
