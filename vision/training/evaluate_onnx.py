#!/usr/bin/env python3
"""Tune the production confidence threshold and evaluate a YOLOX ONNX export."""

from __future__ import annotations

import argparse
import contextlib
import io
import json
import statistics
import time
from collections import Counter, defaultdict
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from pycocotools.coco import COCO
from pycocotools.cocoeval import COCOeval


CLASS_NAMES = (
    "plastic_bottle",
    "aluminum_can",
    "glass",
    "paper",
    "organic",
    "battery",
)

# Validation still favors recall for visually broad categories such as paper and
# organic waste. Production prioritizes a correct abstention over a wrong label.
PRODUCTION_THRESHOLD_FLOORS = {
    "plastic_bottle": 0.70,
    "aluminum_can": 0.55,
    "glass": 0.55,
    "paper": 0.90,
    "organic": 0.65,
    "battery": 0.75,
}


def preprocess(image: np.ndarray, input_size: int) -> tuple[np.ndarray, float]:
    height, width = image.shape[:2]
    ratio = min(input_size / height, input_size / width)
    resized = cv2.resize(
        image,
        (max(1, int(width * ratio)), max(1, int(height * ratio))),
        interpolation=cv2.INTER_LINEAR,
    )
    padded = np.full((input_size, input_size, 3), 114, dtype=np.uint8)
    padded[: resized.shape[0], : resized.shape[1]] = resized
    return padded.transpose(2, 0, 1).astype(np.float32, copy=False)[None, ...], ratio


def decode(outputs: np.ndarray, input_size: int) -> np.ndarray:
    grids = []
    expanded_strides = []
    for stride in (8, 16, 32):
        height = input_size // stride
        width = input_size // stride
        yv, xv = np.meshgrid(np.arange(height), np.arange(width), indexing="ij")
        grid = np.stack((xv, yv), 2).reshape(1, -1, 2)
        grids.append(grid)
        expanded_strides.append(np.full((*grid.shape[:2], 1), stride))
    grid = np.concatenate(grids, axis=1)
    strides = np.concatenate(expanded_strides, axis=1)
    predictions = outputs.copy()
    predictions[..., :2] = (predictions[..., :2] + grid) * strides
    predictions[..., 2:4] = np.exp(predictions[..., 2:4]) * strides
    return predictions


def nms(boxes: np.ndarray, scores: np.ndarray, threshold: float) -> list[int]:
    if len(boxes) == 0:
        return []
    x1, y1, x2, y2 = boxes.T
    areas = np.maximum(0, x2 - x1 + 1) * np.maximum(0, y2 - y1 + 1)
    order = scores.argsort()[::-1]
    keep = []
    while order.size:
        index = int(order[0])
        keep.append(index)
        xx1 = np.maximum(x1[index], x1[order[1:]])
        yy1 = np.maximum(y1[index], y1[order[1:]])
        xx2 = np.minimum(x2[index], x2[order[1:]])
        yy2 = np.minimum(y2[index], y2[order[1:]])
        intersection = np.maximum(0, xx2 - xx1 + 1) * np.maximum(0, yy2 - yy1 + 1)
        iou = intersection / np.maximum(areas[index] + areas[order[1:]] - intersection, 1e-9)
        order = order[np.where(iou <= threshold)[0] + 1]
    return keep


def detect_image(
    session: ort.InferenceSession,
    image: np.ndarray,
    input_size: int,
    score_floor: float = 0.01,
    min_class_margin: float = 0.08,
) -> tuple[list[dict], float]:
    started = time.perf_counter()
    tensor, ratio = preprocess(image, input_size)
    output = session.run(None, {session.get_inputs()[0].name: tensor})[0]
    predictions = decode(output, input_size)[0]
    boxes = predictions[:, :4]
    scores = predictions[:, 4:5] * predictions[:, 5:]
    boxes_xyxy = np.empty_like(boxes)
    boxes_xyxy[:, 0] = boxes[:, 0] - boxes[:, 2] / 2
    boxes_xyxy[:, 1] = boxes[:, 1] - boxes[:, 3] / 2
    boxes_xyxy[:, 2] = boxes[:, 0] + boxes[:, 2] / 2
    boxes_xyxy[:, 3] = boxes[:, 1] + boxes[:, 3] / 2
    boxes_xyxy /= ratio

    top_classes = np.argmax(scores, axis=1)
    top_scores = scores[np.arange(scores.shape[0]), top_classes]
    second_scores = np.partition(scores, -2, axis=1)[:, -2]
    mask = (top_scores > score_floor) & ((top_scores - second_scores) >= min_class_margin)

    detections: list[dict] = []
    height, width = image.shape[:2]
    if np.any(mask):
        candidate_boxes = boxes_xyxy[mask]
        candidate_scores = top_scores[mask]
        candidate_classes = top_classes[mask]
        for selected in nms(candidate_boxes, candidate_scores, 0.45):
            class_index = int(candidate_classes[selected])
            x1, y1, x2, y2 = candidate_boxes[selected]
            x1 = float(np.clip(x1, 0, width))
            y1 = float(np.clip(y1, 0, height))
            x2 = float(np.clip(x2, 0, width))
            y2 = float(np.clip(y2, 0, height))
            normalized_area = ((x2 - x1) / width) * ((y2 - y1) / height)
            if x2 > x1 and y2 > y1 and normalized_area <= 0.85:
                detections.append(
                    {
                        "category_id": class_index + 1,
                        "score": float(candidate_scores[selected]),
                        "bbox_xyxy": [x1, y1, x2, y2],
                    }
                )
    elapsed_ms = (time.perf_counter() - started) * 1000
    return detections, elapsed_ms


def run_split(
    session: ort.InferenceSession,
    coco_root: Path,
    split: str,
    input_size: int,
) -> tuple[COCO, dict[int, list[dict]], list[float]]:
    coco = COCO(str(coco_root / "annotations" / f"instances_{split}2017.json"))
    predictions: dict[int, list[dict]] = {}
    latencies = []
    for index, image_id in enumerate(coco.getImgIds()):
        record = coco.loadImgs(image_id)[0]
        image = cv2.imread(str(coco_root / f"{split}2017" / record["file_name"]))
        if image is None:
            raise RuntimeError(f"Could not read {record['file_name']}")
        detections, latency = detect_image(session, image, input_size)
        predictions[image_id] = detections
        if index >= 5:
            latencies.append(latency)
    return coco, predictions, latencies


def xyxy_iou(left: list[float], right: list[float]) -> float:
    x1 = max(left[0], right[0])
    y1 = max(left[1], right[1])
    x2 = min(left[2], right[2])
    y2 = min(left[3], right[3])
    intersection = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    left_area = max(0.0, left[2] - left[0]) * max(0.0, left[3] - left[1])
    right_area = max(0.0, right[2] - right[0]) * max(0.0, right[3] - right[1])
    return intersection / max(left_area + right_area - intersection, 1e-9)


def threshold_metrics(
    coco: COCO,
    predictions: dict[int, list[dict]],
    thresholds: float | dict[str, float],
) -> dict:
    totals = {class_id: CounterTriplet() for class_id in range(1, len(CLASS_NAMES) + 1)}
    negative_images = 0
    negative_images_with_detections = 0
    negative_detections = 0
    negative_images_by_class = Counter()
    for image_id in coco.getImgIds():
        annotations = coco.loadAnns(coco.getAnnIds(imgIds=[image_id], iscrowd=False))
        ground_truth: dict[int, list[list[float]]] = defaultdict(list)
        for annotation in annotations:
            x, y, width, height = annotation["bbox"]
            ground_truth[annotation["category_id"]].append([x, y, x + width, y + height])

        by_class: dict[int, list[dict]] = defaultdict(list)
        for detection in predictions.get(image_id, []):
            class_name = CLASS_NAMES[detection["category_id"] - 1]
            threshold = thresholds[class_name] if isinstance(thresholds, dict) else thresholds
            if detection["score"] >= threshold:
                by_class[detection["category_id"]].append(detection)

        if not annotations:
            negative_images += 1
            image_detection_count = sum(len(items) for items in by_class.values())
            negative_detections += image_detection_count
            if image_detection_count:
                negative_images_with_detections += 1
            for class_id, items in by_class.items():
                if items:
                    negative_images_by_class[class_id] += 1

        for class_id in totals:
            matched: set[int] = set()
            for detection in sorted(by_class[class_id], key=lambda item: item["score"], reverse=True):
                best_index = -1
                best_iou = 0.0
                for index, target in enumerate(ground_truth[class_id]):
                    if index in matched:
                        continue
                    iou = xyxy_iou(detection["bbox_xyxy"], target)
                    if iou > best_iou:
                        best_iou = iou
                        best_index = index
                if best_index >= 0 and best_iou >= 0.5:
                    matched.add(best_index)
                    totals[class_id].tp += 1
                else:
                    totals[class_id].fp += 1
            totals[class_id].fn += len(ground_truth[class_id]) - len(matched)

    per_class = {}
    for class_id, counts in totals.items():
        precision = counts.tp / max(counts.tp + counts.fp, 1)
        recall = counts.tp / max(counts.tp + counts.fn, 1)
        f1 = 2 * precision * recall / max(precision + recall, 1e-9)
        per_class[CLASS_NAMES[class_id - 1]] = {
            "precision_iou50": precision,
            "recall_iou50": recall,
            "f1_iou50": f1,
            "tp": counts.tp,
            "fp": counts.fp,
            "fn": counts.fn,
            "negative_image_false_positive_rate": (
                negative_images_by_class[class_id] / max(negative_images, 1)
            ),
        }
    macro_f1 = statistics.fmean(item["f1_iou50"] for item in per_class.values())
    macro_recall = statistics.fmean(item["recall_iou50"] for item in per_class.values())
    return {
        "thresholds": thresholds,
        "macro_f1": macro_f1,
        "macro_recall": macro_recall,
        "negative_images": negative_images,
        "negative_images_with_detections": negative_images_with_detections,
        "negative_image_false_positive_rate": negative_images_with_detections / max(negative_images, 1),
        "negative_detections_per_image": negative_detections / max(negative_images, 1),
        "per_class": per_class,
    }


class CounterTriplet:
    def __init__(self):
        self.tp = 0
        self.fp = 0
        self.fn = 0


def tune_class_thresholds(
    coco: COCO,
    predictions: dict[int, list[dict]],
) -> tuple[dict[str, float], dict[str, list[dict]]]:
    selected: dict[str, float] = {}
    all_trials: dict[str, list[dict]] = {}
    for class_name in CLASS_NAMES:
        trials = []
        for threshold in np.arange(0.20, 0.951, 0.025):
            rounded = float(round(threshold, 3))
            metrics = threshold_metrics(coco, predictions, rounded)["per_class"][class_name]
            trial = {"threshold": rounded, **metrics}
            trial["selection_score"] = (
                trial["f1_iou50"] - 0.75 * trial["negative_image_false_positive_rate"]
            )
            trials.append(trial)
        precise = [trial for trial in trials if trial["precision_iou50"] >= 0.85]
        candidates = precise or trials
        best = max(
            candidates,
            key=lambda item: (
                item["selection_score"],
                item["recall_iou50"],
                item["threshold"],
            ),
        )
        selected[class_name] = best["threshold"]
        all_trials[class_name] = trials
    return selected, all_trials


def coco_metrics(coco: COCO, predictions: dict[int, list[dict]]) -> dict:
    records = []
    for image_id, items in predictions.items():
        for item in items:
            x1, y1, x2, y2 = item["bbox_xyxy"]
            records.append(
                {
                    "image_id": image_id,
                    "category_id": item["category_id"],
                    "bbox": [x1, y1, x2 - x1, y2 - y1],
                    "score": item["score"],
                }
            )
    if not records:
        return {"map_50_95": 0.0, "map_50": 0.0, "per_class_ap_50_95": {name: 0.0 for name in CLASS_NAMES}}
    evaluator = COCOeval(coco, coco.loadRes(records), "bbox")
    evaluator.evaluate()
    evaluator.accumulate()
    with contextlib.redirect_stdout(io.StringIO()):
        evaluator.summarize()
    per_class = {}
    precision = evaluator.eval["precision"]
    for class_index, name in enumerate(CLASS_NAMES):
        values = precision[:, :, class_index, 0, -1]
        values = values[values > -1]
        per_class[name] = float(np.mean(values)) if values.size else 0.0
    return {
        "map_50_95": float(evaluator.stats[0]),
        "map_50": float(evaluator.stats[1]),
        "per_class_ap_50_95": per_class,
    }


def latency_summary(values: list[float]) -> dict:
    if not values:
        return {}
    ordered = np.asarray(values)
    return {
        "provider": "CPUExecutionProvider",
        "samples": len(values),
        "mean_ms": float(np.mean(ordered)),
        "p50_ms": float(np.percentile(ordered, 50)),
        "p95_ms": float(np.percentile(ordered, 95)),
    }


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True)
    parser.add_argument("--coco-root", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--input-size", type=int, default=416)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    options = ort.SessionOptions()
    options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(args.model, sess_options=options, providers=["CPUExecutionProvider"])
    coco_root = Path(args.coco_root)

    val_coco, val_predictions, val_latencies = run_split(session, coco_root, "val", args.input_size)
    class_thresholds, threshold_trials = tune_class_thresholds(val_coco, val_predictions)
    class_thresholds = {
        class_name: max(threshold, PRODUCTION_THRESHOLD_FLOORS[class_name])
        for class_name, threshold in class_thresholds.items()
    }
    test_coco, test_predictions, test_latencies = run_split(session, coco_root, "test", args.input_size)

    result = {
        "model": Path(args.model).name,
        "class_order": list(CLASS_NAMES),
        "input_size": args.input_size,
        "minimum_class_margin": 0.08,
        "selected_confidence_threshold": min(class_thresholds.values()),
        "selected_class_thresholds": class_thresholds,
        "threshold_selection": "per-class validation F1 with precision >= 0.85 when feasible, a hard-negative false-positive penalty, and conservative production safety floors; IoU=0.50",
        "production_threshold_floors": PRODUCTION_THRESHOLD_FLOORS,
        "validation": {
            "coco": coco_metrics(val_coco, val_predictions),
            "selected_threshold": threshold_metrics(val_coco, val_predictions, class_thresholds),
        },
        "test": {
            "coco": coco_metrics(test_coco, test_predictions),
            "selected_threshold": threshold_metrics(test_coco, test_predictions, class_thresholds),
        },
        "cpu_latency": latency_summary(val_latencies + test_latencies),
        "threshold_trials": threshold_trials,
    }
    Path(args.output).write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
