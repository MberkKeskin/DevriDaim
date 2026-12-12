#!/usr/bin/env python3
"""Regression check for the production waste-detection endpoint."""

from __future__ import annotations

import base64
import json
import mimetypes
import urllib.request
from pathlib import Path


VISION_DIR = Path(__file__).resolve().parents[1]
ENDPOINT = "http://127.0.0.1:8000/v1/detect"
NEGATIVE_DIR = VISION_DIR / "artifacts" / "hard_negatives_v2" / "test"
POSITIVE_SAMPLE = VISION_DIR / "artifacts" / "sample_plastic_bottle.jpg"


def detect(path: Path) -> dict:
    body = json.dumps(
        {
            "imageBase64": base64.b64encode(path.read_bytes()).decode("ascii"),
            "mimeType": mimetypes.guess_type(path.name)[0] or "image/jpeg",
        }
    ).encode("utf-8")
    request = urllib.request.Request(
        ENDPOINT,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def main() -> None:
    negative_failures = []
    for path in sorted(item for item in NEGATIVE_DIR.iterdir() if item.is_file()):
        detections = detect(path)["detections"]
        if detections:
            negative_failures.append((path.name, detections))

    positive = detect(POSITIVE_SAMPLE)
    positive_detections = positive["detections"]
    assert not negative_failures, f"Hard-negative false positives: {negative_failures}"
    assert positive_detections, "Plastic-bottle sample produced no detection"
    assert positive_detections[0]["wasteKey"] == "plastic_bottle", positive_detections
    print(
        json.dumps(
            {
                "hardNegatives": len(list(NEGATIVE_DIR.iterdir())),
                "hardNegativeDetections": 0,
                "positiveClass": positive_detections[0]["wasteKey"],
                "positiveConfidence": positive_detections[0]["confidence"],
                "modelVersion": positive["model"]["version"],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
