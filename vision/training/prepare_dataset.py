#!/usr/bin/env python3
"""Build a leakage-safe six-class COCO dataset for Devridaim.

The script intentionally maps only labels whose semantics match the mobile app. Broad
"plastic" and "metal" labels are ignored instead of being mislabeled as PET bottles or
aluminium drink cans.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Iterator

import imagehash
import yaml
from PIL import Image, UnidentifiedImageError
from tqdm import tqdm


CLASS_KEYS = (
    "plastic_bottle",
    "aluminum_can",
    "glass",
    "paper",
    "organic",
    "battery",
)
CLASS_TO_ID = {name: index + 1 for index, name in enumerate(CLASS_KEYS)}
IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}

SOURCE_METADATA = {
    "drinking": {
        "title": "Drinking Waste Classification / object-detection labels",
        "url": "https://www.kaggle.com/datasets/arkadiyhacks/drinking-waste-classification",
        "license": "CC0-1.0",
        "role": "real phone images for PET bottle, glass bottle and aluminium can",
    },
    "trash_detection": {
        "title": "Trash Detection Dataset",
        "url": "https://doi.org/10.17632/z732f9pwxt.1",
        "license": "CC-BY-4.0",
        "role": "real waste scenes for paper/cardboard, glass and biodegradable waste",
    },
    "taco": {
        "title": "TACO: Trash Annotations in Context",
        "url": "https://github.com/pedropro/TACO",
        "license": "image-level source license; annotation toolkit MIT",
        "role": "real litter-in-context diversity; only exact matching categories",
    },
    "synthetic": {
        "title": "Synthetic Outdoor Waste Object Detection Dataset",
        "url": "https://doi.org/10.17632/2x69gjbcz6.2",
        "license": "CC-BY-4.0",
        "role": "rare battery/organic examples and multi-object outdoor scenes",
    },
    "recybat": {
        "title": "RecyBat24",
        "url": "https://doi.org/10.5281/zenodo.15490523",
        "license": "CC-BY-4.0",
        "role": "real battery images with instance annotations",
    },
    "plastic_vision": {
        "title": "PlasticVision-BD",
        "url": "https://doi.org/10.17632/wsxmhf8sgv.2",
        "license": "CC-BY-4.0",
        "role": "real plastic-bottle scenes with diverse lighting and backgrounds",
    },
    "negative": {
        "title": "Devridaim hard-negative image set",
        "url": "local/user and public-domain background images",
        "license": "tracked per input bundle",
        "role": "images that contain none of the six supported waste classes",
    },
}


@dataclass(frozen=True)
class NormalizedBox:
    class_id: int
    x_center: float
    y_center: float
    width: float
    height: float


@dataclass(frozen=True)
class Candidate:
    source: str
    source_id: str
    image_path: Path
    split: str
    boxes: tuple[NormalizedBox, ...]


def stable_bucket(value: str, buckets: int = 100) -> int:
    return int(hashlib.sha256(value.encode("utf-8")).hexdigest()[:8], 16) % buckets


def assigned_split(source: str, source_id: str, hinted: str | None) -> str:
    normalized = (hinted or "").lower()
    if normalized in {"test"}:
        return "test"
    if normalized in {"valid", "validation", "val"}:
        if source == "synthetic":
            return "val" if stable_bucket(f"{source}:{source_id}") < 50 else "test"
        return "val"
    if normalized == "train":
        return "train"

    bucket = stable_bucket(f"{source}:{source_id}")
    if bucket < 75:
        return "train"
    if bucket < 90:
        return "val"
    return "test"


def hinted_split(path: Path) -> str | None:
    for part in reversed(path.parts):
        value = part.lower()
        if value in {"train", "test", "valid", "validation", "val"}:
            return value
    return None


def find_label_for_image(image_path: Path) -> Path | None:
    sibling = image_path.with_suffix(".txt")
    if sibling.exists():
        return sibling
    parts = list(image_path.parts)
    for index in range(len(parts) - 2, -1, -1):
        if parts[index].lower() == "images":
            candidate_parts = parts.copy()
            candidate_parts[index] = "labels"
            candidate = Path(*candidate_parts).with_suffix(".txt")
            if candidate.exists():
                return candidate
    return None


def parse_yolo_label(
    path: Path,
    class_mapping: dict[int, int],
    max_box_area: float = 0.80,
) -> tuple[NormalizedBox, ...]:
    boxes: list[NormalizedBox] = []
    for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        fields = line.strip().split()
        if len(fields) < 5:
            continue
        try:
            source_class = int(float(fields[0]))
            values = tuple(float(value) for value in fields[1:5])
        except ValueError:
            continue
        target_class = class_mapping.get(source_class)
        if target_class is None or not all(math.isfinite(value) for value in values):
            continue
        x_center, y_center, width, height = values
        if (
            width <= 0.004
            or height <= 0.004
            or width * height <= 0.00004
            or width * height > max_box_area
        ):
            continue
        x1 = max(0.0, x_center - width / 2)
        y1 = max(0.0, y_center - height / 2)
        x2 = min(1.0, x_center + width / 2)
        y2 = min(1.0, y_center + height / 2)
        if x2 - x1 <= 0.004 or y2 - y1 <= 0.004:
            continue
        boxes.append(
            NormalizedBox(
                class_id=target_class,
                x_center=(x1 + x2) / 2,
                y_center=(y1 + y2) / 2,
                width=x2 - x1,
                height=y2 - y1,
            )
        )
    return tuple(boxes)


def drinking_target_from_name(path: Path) -> int | None:
    name = path.stem.lower().replace("_", "").replace("-", "")
    if name.startswith("alucan") or name.startswith("aluminiumcan"):
        return CLASS_TO_ID["aluminum_can"]
    if name.startswith("glass"):
        return CLASS_TO_ID["glass"]
    if name.startswith("pet"):
        return CLASS_TO_ID["plastic_bottle"]
    return None


def iter_drinking(root: Path) -> Iterator[Candidate]:
    for image_path in sorted(path for path in root.rglob("*") if path.suffix.lower() in IMAGE_SUFFIXES):
        target_class = drinking_target_from_name(image_path)
        label_path = find_label_for_image(image_path)
        if target_class is None or label_path is None:
            continue
        boxes = parse_yolo_label(label_path, {index: target_class for index in range(20)})
        if boxes:
            source_id = image_path.relative_to(root).as_posix()
            yield Candidate(
                source="drinking",
                source_id=source_id,
                image_path=image_path,
                split=assigned_split("drinking", source_id, None),
                boxes=boxes,
            )


def iter_yolo_source(
    root: Path,
    source: str,
    class_mapping: dict[int, int],
) -> Iterator[Candidate]:
    for image_path in sorted(path for path in root.rglob("*") if path.suffix.lower() in IMAGE_SUFFIXES):
        label_path = find_label_for_image(image_path)
        if label_path is None:
            continue
        boxes = parse_yolo_label(label_path, class_mapping)
        if not boxes:
            continue
        source_id = image_path.relative_to(root).as_posix()
        yield Candidate(
            source=source,
            source_id=source_id,
            image_path=image_path,
            split=assigned_split(source, source_id, hinted_split(image_path)),
            boxes=boxes,
        )


def normalize_class_name(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", value.strip().lower()).strip("_")


def load_yolo_names(root: Path) -> dict[int, str]:
    yaml_paths = sorted([*root.rglob("data.yaml"), *root.rglob("data.yml")])
    if not yaml_paths:
        raise RuntimeError(f"YOLO class file not found under {root}")
    payload = yaml.safe_load(yaml_paths[0].read_text(encoding="utf-8"))
    names = payload.get("names") if isinstance(payload, dict) else None
    if isinstance(names, list):
        return {index: str(name) for index, name in enumerate(names)}
    if isinstance(names, dict):
        return {int(index): str(name) for index, name in names.items()}
    raise RuntimeError(f"Invalid names section in {yaml_paths[0]}")


def iter_named_yolo_source(
    root: Path,
    source: str,
    aliases: dict[str, str],
) -> Iterator[Candidate]:
    names = load_yolo_names(root)
    class_mapping = {
        source_id: CLASS_TO_ID[aliases[normalized]]
        for source_id, name in names.items()
        if (normalized := normalize_class_name(name)) in aliases
    }
    if not class_mapping:
        raise RuntimeError(f"No supported classes found for {source}: {names}")
    yield from iter_yolo_source(root, source, class_mapping)


TACO_CLASS_MAP = {
    "Clear plastic bottle": "plastic_bottle",
    "Other plastic bottle": "plastic_bottle",
    "Drink can": "aluminum_can",
    "Glass bottle": "glass",
    "Glass jar": "glass",
    "Other carton": "paper",
    "Egg carton": "paper",
    "Drink carton": "paper",
    "Corrugated carton": "paper",
    "Meal carton": "paper",
    "Pizza box": "paper",
    "Magazine paper": "paper",
    "Wrapping paper": "paper",
    "Normal paper": "paper",
    "Paper bag": "paper",
    "Food waste": "organic",
    "Battery": "battery",
}


def locate_taco_annotations(root: Path) -> Path | None:
    candidates = [
        root / "data" / "annotations.json",
        root / "annotations.json",
    ]
    candidates.extend(root.rglob("annotations.json"))
    return next((path for path in candidates if path.exists()), None)


def iter_taco(root: Path) -> Iterator[Candidate]:
    annotation_path = locate_taco_annotations(root)
    if annotation_path is None:
        return
    payload = json.loads(annotation_path.read_text(encoding="utf-8"))
    category_names = {item["id"]: item["name"] for item in payload["categories"]}
    image_records = {item["id"]: item for item in payload["images"]}
    annotations_by_image: dict[int, list[dict]] = defaultdict(list)
    for annotation in payload["annotations"]:
        annotations_by_image[annotation["image_id"]].append(annotation)

    for image_id, annotations in annotations_by_image.items():
        record = image_records[image_id]
        width = float(record["width"])
        height = float(record["height"])
        boxes: list[NormalizedBox] = []
        for annotation in annotations:
            target_name = TACO_CLASS_MAP.get(category_names[annotation["category_id"]])
            if target_name is None:
                continue
            x, y, box_width, box_height = (float(value) for value in annotation["bbox"])
            if box_width <= 2 or box_height <= 2:
                continue
            x1 = max(0.0, x / width)
            y1 = max(0.0, y / height)
            x2 = min(1.0, (x + box_width) / width)
            y2 = min(1.0, (y + box_height) / height)
            if x2 <= x1 or y2 <= y1:
                continue
            if (x2 - x1) * (y2 - y1) > 0.80:
                continue
            boxes.append(
                NormalizedBox(
                    class_id=CLASS_TO_ID[target_name],
                    x_center=(x1 + x2) / 2,
                    y_center=(y1 + y2) / 2,
                    width=x2 - x1,
                    height=y2 - y1,
                )
            )
        image_path = annotation_path.parent / record["file_name"]
        if boxes and image_path.exists():
            source_id = str(record["id"])
            yield Candidate(
                source="taco",
                source_id=source_id,
                image_path=image_path,
                split=assigned_split("taco", source_id, None),
                boxes=tuple(boxes),
            )


def iter_recybat(root: Path) -> Iterator[Candidate]:
    annotation_paths = sorted(root.rglob("instance_segmentation_annotations.json"))
    if not annotation_paths:
        annotation_paths = sorted(root.rglob("instances*.json"))

    for annotation_path in annotation_paths:
        payload = json.loads(annotation_path.read_text(encoding="utf-8"))
        images = {int(item["id"]): item for item in payload.get("images", [])}
        by_image: dict[int, list[dict]] = defaultdict(list)
        for annotation in payload.get("annotations", []):
            if "bbox" in annotation:
                by_image[int(annotation["image_id"])].append(annotation)

        file_index = {
            path.name: path
            for path in annotation_path.parent.rglob("*")
            if path.suffix.lower() in IMAGE_SUFFIXES
        }
        if not file_index:
            file_index = {
                path.name: path
                for path in root.rglob("*")
                if path.suffix.lower() in IMAGE_SUFFIXES
            }

        for image_id, annotations in by_image.items():
            record = images.get(image_id)
            if not record:
                continue
            image_path = file_index.get(Path(record["file_name"]).name)
            if image_path is None:
                continue
            width = float(record["width"])
            height = float(record["height"])
            boxes: list[NormalizedBox] = []
            for annotation in annotations:
                x, y, box_width, box_height = (float(value) for value in annotation["bbox"])
                if box_width <= 2 or box_height <= 2:
                    continue
                x1 = max(0.0, x / width)
                y1 = max(0.0, y / height)
                x2 = min(1.0, (x + box_width) / width)
                y2 = min(1.0, (y + box_height) / height)
                normalized_width = x2 - x1
                normalized_height = y2 - y1
                if normalized_width <= 0.004 or normalized_height <= 0.004:
                    continue
                if normalized_width * normalized_height > 0.80:
                    continue
                boxes.append(
                    NormalizedBox(
                        class_id=CLASS_TO_ID["battery"],
                        x_center=(x1 + x2) / 2,
                        y_center=(y1 + y2) / 2,
                        width=normalized_width,
                        height=normalized_height,
                    )
                )
            if not boxes:
                continue

            source_id = f"{annotation_path.parent.name}:{record['file_name']}"
            hint = hinted_split(annotation_path)
            if (hint or "").lower() in {"val", "valid", "validation"}:
                split = "val" if stable_bucket(f"recybat:{source_id}") < 50 else "test"
            else:
                split = assigned_split("recybat", source_id, hint)
            yield Candidate(
                source="recybat",
                source_id=source_id,
                image_path=image_path,
                split=split,
                boxes=tuple(boxes),
            )


def iter_negatives(root: Path) -> Iterator[Candidate]:
    for image_path in sorted(path for path in root.rglob("*") if path.suffix.lower() in IMAGE_SUFFIXES):
        source_id = image_path.relative_to(root).as_posix()
        yield Candidate(
            source="negative",
            source_id=source_id,
            image_path=image_path,
            split=assigned_split("negative", source_id, hinted_split(image_path)),
            boxes=(),
        )


def cap_training_candidates(
    candidates: list[Candidate],
    max_images_per_source_class: int,
    max_negative_images: int,
) -> list[Candidate]:
    kept: list[Candidate] = []
    class_counts: Counter = Counter()
    negative_counts: Counter = Counter()
    ordered = sorted(
        candidates,
        key=lambda item: hashlib.sha256(
            f"{item.source}:{item.source_id}".encode("utf-8")
        ).hexdigest(),
    )
    for candidate in ordered:
        if candidate.source == "negative":
            split_limit = max_negative_images if candidate.split == "train" else max(100, max_negative_images // 5)
            if negative_counts[candidate.split] >= split_limit:
                continue
            negative_counts[candidate.split] += 1
            kept.append(candidate)
            continue
        if candidate.split != "train" or max_images_per_source_class <= 0:
            kept.append(candidate)
            continue
        classes = {box.class_id for box in candidate.boxes}
        if not classes:
            continue
        if not any(
            class_counts[(candidate.source, class_id)] < max_images_per_source_class
            for class_id in classes
        ):
            continue
        kept.append(candidate)
        for class_id in classes:
            class_counts[(candidate.source, class_id)] += 1
    return kept


def collect_candidates(args: argparse.Namespace) -> list[Candidate]:
    sources: list[Iterable[Candidate]] = []
    if args.drinking_root:
        sources.append(iter_drinking(Path(args.drinking_root)))
    if args.trash_root:
        sources.append(
            iter_yolo_source(
                Path(args.trash_root),
                "trash_detection",
                {
                    0: CLASS_TO_ID["organic"],
                    1: CLASS_TO_ID["paper"],
                    2: CLASS_TO_ID["glass"],
                    4: CLASS_TO_ID["paper"],
                },
            )
        )
    if args.taco_root:
        sources.append(iter_taco(Path(args.taco_root)))
    if args.recybat_root:
        sources.append(iter_recybat(Path(args.recybat_root)))
    if args.plastic_vision_root:
        sources.append(
            iter_named_yolo_source(
                Path(args.plastic_vision_root),
                "plastic_vision",
                {
                    "plastic_bottle": "plastic_bottle",
                    "plasticbottle": "plastic_bottle",
                    "bottle": "plastic_bottle",
                },
            )
        )
    if args.synthetic_root:
        sources.append(
            iter_yolo_source(
                Path(args.synthetic_root),
                "synthetic",
                {
                    1: CLASS_TO_ID["paper"],
                    2: CLASS_TO_ID["paper"],
                    4: CLASS_TO_ID["glass"],
                    5: CLASS_TO_ID["organic"],
                    6: CLASS_TO_ID["battery"],
                },
            )
        )
    if args.negative_root:
        sources.append(iter_negatives(Path(args.negative_root)))
    candidates: list[Candidate] = []
    for source in sources:
        candidates.extend(source)
    return cap_training_candidates(
        candidates,
        max_images_per_source_class=args.max_images_per_source_class,
        max_negative_images=args.max_negative_images,
    )


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def build_dataset(candidates: list[Candidate], output: Path) -> dict:
    annotations_dir = output / "annotations"
    annotations_dir.mkdir(parents=True, exist_ok=True)
    for split_dir in ("train2017", "val2017", "test2017"):
        (output / split_dir).mkdir(parents=True, exist_ok=True)

    coco = {
        split: {
            "info": {"description": "Devridaim six-class waste detection dataset", "version": "1.0"},
            "licenses": [],
            "images": [],
            "annotations": [],
            "categories": [
                {"id": class_id, "name": class_name, "supercategory": "waste"}
                for class_name, class_id in CLASS_TO_ID.items()
            ],
        }
        for split in ("train", "val", "test")
    }
    seen_sha: set[str] = set()
    seen_phash: set[str] = set()
    manifest: list[dict] = []
    skipped = Counter()
    image_counts = Counter()
    box_counts = Counter()
    next_image_id = Counter({"train": 1, "val": 1, "test": 1})
    next_annotation_id = Counter({"train": 1, "val": 1, "test": 1})

    for candidate in tqdm(candidates, desc="validating and exporting images"):
        try:
            image_sha = sha256_file(candidate.image_path)
            if image_sha in seen_sha:
                skipped["exact_duplicate"] += 1
                continue
            with Image.open(candidate.image_path) as opened:
                orientation = int(opened.getexif().get(274, 1))
                if orientation != 1:
                    skipped["non_normal_exif_orientation"] += 1
                    continue
                image = opened.convert("RGB")
                width, height = image.size
                if width < 96 or height < 96 or width * height > 30_000_000:
                    skipped["invalid_dimensions"] += 1
                    continue
                max_export_dimension = 960
                if max(width, height) > max_export_dimension:
                    scale = max_export_dimension / max(width, height)
                    resized_width = max(96, round(width * scale))
                    resized_height = max(96, round(height * scale))
                    image = image.resize((resized_width, resized_height), Image.Resampling.LANCZOS)
                    width, height = image.size
                    skipped["resized_for_training_io"] += 1
                perceptual_hash = str(imagehash.phash(image))
                if perceptual_hash in seen_phash:
                    skipped["perceptual_duplicate"] += 1
                    continue

                split = candidate.split
                image_id = next_image_id[split]
                next_image_id[split] += 1
                file_name = f"{candidate.source}_{image_id:06d}_{image_sha[:10]}.jpg"
                image.save(output / f"{split}2017" / file_name, "JPEG", quality=92)
        except (OSError, UnidentifiedImageError, ValueError):
            skipped["corrupt_image"] += 1
            continue

        seen_sha.add(image_sha)
        seen_phash.add(perceptual_hash)
        coco[split]["images"].append(
            {"id": image_id, "file_name": file_name, "width": width, "height": height}
        )
        for box in candidate.boxes:
            x = (box.x_center - box.width / 2) * width
            y = (box.y_center - box.height / 2) * height
            box_width = box.width * width
            box_height = box.height * height
            annotation_id = next_annotation_id[split]
            next_annotation_id[split] += 1
            coco[split]["annotations"].append(
                {
                    "id": annotation_id,
                    "image_id": image_id,
                    "category_id": box.class_id,
                    "bbox": [round(x, 3), round(y, 3), round(box_width, 3), round(box_height, 3)],
                    "area": round(box_width * box_height, 3),
                    "iscrowd": 0,
                }
            )
            box_counts[(split, CLASS_KEYS[box.class_id - 1])] += 1

        image_counts[(split, candidate.source)] += 1
        manifest.append(
            {
                "output": f"{split}2017/{file_name}",
                "source": candidate.source,
                "source_id": candidate.source_id,
                "source_sha256": image_sha,
                "perceptual_hash": perceptual_hash,
                "split": split,
                "width": width,
                "height": height,
                "classes": sorted({CLASS_KEYS[box.class_id - 1] for box in candidate.boxes}),
            }
        )

    for split in ("train", "val", "test"):
        annotation_path = annotations_dir / f"instances_{split}2017.json"
        annotation_path.write_text(json.dumps(coco[split], ensure_ascii=False), encoding="utf-8")

    present_classes = {
        name for (_, name), count in box_counts.items() if count > 0
    }
    missing_classes = sorted(set(CLASS_KEYS) - present_classes)
    if missing_classes:
        raise RuntimeError(f"Prepared data is missing classes: {', '.join(missing_classes)}")

    summary = {
        "class_order": list(CLASS_KEYS),
        "sources": SOURCE_METADATA,
        "images_by_split_and_source": {
            f"{split}/{source}": count for (split, source), count in sorted(image_counts.items())
        },
        "boxes_by_split_and_class": {
            f"{split}/{name}": count for (split, name), count in sorted(box_counts.items())
        },
        "skipped": dict(skipped),
        "total_images": len(manifest),
        "total_boxes": sum(box_counts.values()),
        "split_policy": {
            "drinking_and_taco": "stable source-id hash: 75% train, 15% validation, 10% test",
            "trash_detection": "publisher split preserved",
            "synthetic": "publisher train preserved; publisher validation deterministically halved into validation/test",
            "deduplication": "exact SHA-256 and exact perceptual pHash before export; first real source wins",
            "hard_negatives": "empty COCO annotation list; capped independently per split",
        },
        "box_policy": "Training boxes covering more than 80% of the image are rejected as likely classification/full-frame labels.",
        "semantic_policy": "Broad plastic and metal labels were excluded; only labels matching the app's PET-bottle and aluminium-drink-can semantics were used.",
    }
    (output / "manifest.jsonl").write_text(
        "\n".join(json.dumps(item, ensure_ascii=False) for item in manifest) + "\n",
        encoding="utf-8",
    )
    (output / "data_card.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (output / "class_map.json").write_text(
        json.dumps(list(CLASS_KEYS), ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return summary


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--drinking-root")
    parser.add_argument("--trash-root")
    parser.add_argument("--taco-root")
    parser.add_argument("--recybat-root")
    parser.add_argument("--plastic-vision-root")
    parser.add_argument("--synthetic-root")
    parser.add_argument("--negative-root")
    parser.add_argument("--max-images-per-source-class", type=int, default=1800)
    parser.add_argument("--max-negative-images", type=int, default=1200)
    parser.add_argument("--output", required=True)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    candidates = collect_candidates(args)
    if not candidates:
        raise SystemExit("No annotated images found. Check the extracted dataset roots.")
    summary = build_dataset(candidates, Path(args.output))
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
