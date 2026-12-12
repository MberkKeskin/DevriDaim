from __future__ import annotations

import base64
import binascii
import json
import os
import time
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Final

import cv2
import numpy as np
import onnxruntime as ort
from fastapi import FastAPI, HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field


SERVICE_DIR: Final = Path(__file__).resolve().parent
MODEL_PATH = Path(
    os.getenv(
        "DEVRIDAIM_MODEL_PATH",
        str(SERVICE_DIR.parent / "models" / "devridaim_yolox_nano.onnx"),
    )
)
CLASS_MAP_PATH = Path(os.getenv("DEVRIDAIM_CLASS_MAP", str(SERVICE_DIR / "class_map.json")))
INPUT_SIZE = int(os.getenv("DEVRIDAIM_INPUT_SIZE", "416"))
CONFIDENCE_THRESHOLD = float(os.getenv("DEVRIDAIM_CONFIDENCE_THRESHOLD", "0.55"))
NMS_THRESHOLD = float(os.getenv("DEVRIDAIM_NMS_THRESHOLD", "0.45"))
MIN_CLASS_MARGIN = float(os.getenv("DEVRIDAIM_MIN_CLASS_MARGIN", "0.08"))
MAX_DETECTIONS = int(os.getenv("DEVRIDAIM_MAX_DETECTIONS", "20"))
MAX_BOX_AREA_RATIO = float(os.getenv("DEVRIDAIM_MAX_BOX_AREA_RATIO", "0.85"))
MAX_IMAGE_BYTES = int(os.getenv("DEVRIDAIM_MAX_IMAGE_BYTES", str(8 * 1024 * 1024)))
MAX_IMAGE_PIXELS = int(os.getenv("DEVRIDAIM_MAX_IMAGE_PIXELS", str(20_000_000)))
MODEL_VERSION = os.getenv("DEVRIDAIM_MODEL_VERSION", "20260821-nano416-v21")


class DetectRequest(BaseModel):
    imageBase64: str = Field(min_length=100)
    mimeType: str = Field(default="image/jpeg", pattern=r"^image/(jpeg|png|webp)$")


class BoundingBox(BaseModel):
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    width: float = Field(gt=0, le=1)
    height: float = Field(gt=0, le=1)


class Detection(BaseModel):
    wasteKey: str
    confidence: float = Field(ge=0, le=1)
    box: BoundingBox


class ModelMetadata(BaseModel):
    name: str
    version: str
    backend: str
    inputSize: int


class DetectResponse(BaseModel):
    detections: list[Detection]
    imageWidth: int
    imageHeight: int
    latencyMs: int
    model: ModelMetadata


@dataclass(frozen=True)
class PreparedImage:
    tensor: np.ndarray
    original_width: int
    original_height: int
    resize_ratio: float


def load_class_names() -> list[str]:
    values = json.loads(CLASS_MAP_PATH.read_text(encoding="utf-8"))
    if not isinstance(values, list) or len(values) != 6 or not all(isinstance(item, str) for item in values):
        raise RuntimeError("class_map.json must contain the six Devridaim class keys in model order")
    return values


CLASS_NAMES = load_class_names()
DEFAULT_CLASS_THRESHOLDS: Final = {
    "plastic_bottle": 0.70,
    "aluminum_can": 0.60,
    "glass": 0.575,
    "paper": 0.90,
    "organic": 0.65,
    "battery": 0.75,
}


def load_class_thresholds() -> dict[str, float]:
    configured = os.getenv("DEVRIDAIM_CLASS_THRESHOLDS")
    values = DEFAULT_CLASS_THRESHOLDS.copy()
    if configured:
        try:
            parsed = json.loads(configured)
        except json.JSONDecodeError as exc:
            raise RuntimeError("DEVRIDAIM_CLASS_THRESHOLDS must be valid JSON") from exc
        if not isinstance(parsed, dict):
            raise RuntimeError("DEVRIDAIM_CLASS_THRESHOLDS must be a JSON object")
        for class_name, threshold in parsed.items():
            if class_name not in CLASS_NAMES or not isinstance(threshold, (int, float)):
                raise RuntimeError(f"Invalid class threshold: {class_name}")
            if not 0 < float(threshold) < 1:
                raise RuntimeError(f"Class threshold must be between 0 and 1: {class_name}")
            values[class_name] = float(threshold)
    return {name: max(CONFIDENCE_THRESHOLD, values[name]) for name in CLASS_NAMES}


CLASS_THRESHOLDS = load_class_thresholds()
SESSION: ort.InferenceSession | None = None
SESSION_ERROR: str | None = None

if MODEL_PATH.exists():
    try:
        available = ort.get_available_providers()
        providers = ["CUDAExecutionProvider", "CPUExecutionProvider"] if "CUDAExecutionProvider" in available else ["CPUExecutionProvider"]
        options = ort.SessionOptions()
        options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        options.intra_op_num_threads = max(1, min(4, os.cpu_count() or 1))
        SESSION = ort.InferenceSession(str(MODEL_PATH), sess_options=options, providers=providers)
    except Exception as exc:  # pragma: no cover - depends on the runtime/model file
        SESSION_ERROR = f"{type(exc).__name__}: {exc}"
else:
    SESSION_ERROR = f"Model file not found: {MODEL_PATH}"


app = FastAPI(
    title="Devridaim Waste Detection Service",
    version="1.0.0",
    description="Stateless YOLOX-Nano ONNX inference for Devridaim's six waste classes.",
)


def decode_image(image_base64: str) -> Image.Image:
    try:
        payload = base64.b64decode(image_base64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(status_code=400, detail="INVALID_BASE64") from exc
    if len(payload) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="IMAGE_TOO_LARGE")

    try:
        image = Image.open(BytesIO(payload))
        image = ImageOps.exif_transpose(image)
        image.load()
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(status_code=400, detail="INVALID_IMAGE") from exc

    if image.width <= 0 or image.height <= 0 or image.width * image.height > MAX_IMAGE_PIXELS:
        raise HTTPException(status_code=413, detail="IMAGE_DIMENSIONS_NOT_ALLOWED")
    return image.convert("RGB")


def prepare_image(image: Image.Image) -> PreparedImage:
    rgb = np.asarray(image)
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    height, width = bgr.shape[:2]
    ratio = min(INPUT_SIZE / height, INPUT_SIZE / width)
    resized = cv2.resize(
        bgr,
        (max(1, int(width * ratio)), max(1, int(height * ratio))),
        interpolation=cv2.INTER_LINEAR,
    )
    padded = np.full((INPUT_SIZE, INPUT_SIZE, 3), 114, dtype=np.uint8)
    padded[: resized.shape[0], : resized.shape[1]] = resized
    tensor = padded.transpose(2, 0, 1).astype(np.float32, copy=False)[None, ...]
    return PreparedImage(tensor, width, height, ratio)


def demo_postprocess(outputs: np.ndarray) -> np.ndarray:
    grids: list[np.ndarray] = []
    expanded_strides: list[np.ndarray] = []
    for stride in (8, 16, 32):
        height = INPUT_SIZE // stride
        width = INPUT_SIZE // stride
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
    keep: list[int] = []
    while order.size > 0:
        index = int(order[0])
        keep.append(index)
        xx1 = np.maximum(x1[index], x1[order[1:]])
        yy1 = np.maximum(y1[index], y1[order[1:]])
        xx2 = np.minimum(x2[index], x2[order[1:]])
        yy2 = np.minimum(y2[index], y2[order[1:]])
        width = np.maximum(0.0, xx2 - xx1 + 1)
        height = np.maximum(0.0, yy2 - yy1 + 1)
        overlap = width * height
        iou = overlap / np.maximum(areas[index] + areas[order[1:]] - overlap, 1e-9)
        order = order[np.where(iou <= threshold)[0] + 1]
    return keep


def infer(prepared: PreparedImage) -> list[Detection]:
    if SESSION is None:
        raise HTTPException(status_code=503, detail="MODEL_NOT_READY")

    input_name = SESSION.get_inputs()[0].name
    raw = SESSION.run(None, {input_name: prepared.tensor})[0]
    predictions = demo_postprocess(raw)[0]
    boxes = predictions[:, :4]
    class_scores = predictions[:, 4:5] * predictions[:, 5:]

    boxes_xyxy = np.empty_like(boxes)
    boxes_xyxy[:, 0] = boxes[:, 0] - boxes[:, 2] / 2
    boxes_xyxy[:, 1] = boxes[:, 1] - boxes[:, 3] / 2
    boxes_xyxy[:, 2] = boxes[:, 0] + boxes[:, 2] / 2
    boxes_xyxy[:, 3] = boxes[:, 1] + boxes[:, 3] / 2
    boxes_xyxy /= prepared.resize_ratio

    # One anchor must not produce several competing labels for the same object.
    # Keep only the strongest class, require separation from the runner-up, and
    # then suppress overlapping boxes across all classes in one NMS pass.
    top_classes = np.argmax(class_scores, axis=1)
    top_scores = class_scores[np.arange(class_scores.shape[0]), top_classes]
    second_scores = np.partition(class_scores, -2, axis=1)[:, -2]
    class_margins = top_scores - second_scores
    thresholds = np.asarray([CLASS_THRESHOLDS[CLASS_NAMES[index]] for index in top_classes])
    candidates = (top_scores >= thresholds) & (class_margins >= MIN_CLASS_MARGIN)

    found: list[tuple[float, int, np.ndarray]] = []
    if np.any(candidates):
        candidate_boxes = boxes_xyxy[candidates]
        candidate_scores = top_scores[candidates]
        candidate_classes = top_classes[candidates]
        for selected in nms(candidate_boxes, candidate_scores, NMS_THRESHOLD):
            found.append(
                (
                    float(candidate_scores[selected]),
                    int(candidate_classes[selected]),
                    candidate_boxes[selected],
                )
            )

    found.sort(key=lambda item: item[0], reverse=True)
    detections: list[Detection] = []
    for score, class_index, box in found[:MAX_DETECTIONS]:
        x1 = float(np.clip(box[0], 0, prepared.original_width))
        y1 = float(np.clip(box[1], 0, prepared.original_height))
        x2 = float(np.clip(box[2], 0, prepared.original_width))
        y2 = float(np.clip(box[3], 0, prepared.original_height))
        if x2 - x1 < 2 or y2 - y1 < 2:
            continue
        normalized_width = (x2 - x1) / prepared.original_width
        normalized_height = (y2 - y1) / prepared.original_height
        if normalized_width * normalized_height > MAX_BOX_AREA_RATIO:
            continue
        detections.append(
            Detection(
                wasteKey=CLASS_NAMES[class_index],
                confidence=score,
                box=BoundingBox(
                    x=x1 / prepared.original_width,
                    y=y1 / prepared.original_height,
                    width=normalized_width,
                    height=normalized_height,
                ),
            )
        )
    return detections


@app.get("/health")
def health() -> dict[str, object]:
    return {
        "ok": SESSION is not None,
        "modelLoaded": SESSION is not None,
        "modelPath": MODEL_PATH.name,
        "modelVersion": MODEL_VERSION,
        "classes": CLASS_NAMES,
        "inputSize": INPUT_SIZE,
        "classThresholds": CLASS_THRESHOLDS,
        "minimumClassMargin": MIN_CLASS_MARGIN,
        "maxBoxAreaRatio": MAX_BOX_AREA_RATIO,
        "providers": SESSION.get_providers() if SESSION else [],
        "error": SESSION_ERROR,
        "imageStorage": "disabled",
    }


@app.post("/v1/detect", response_model=DetectResponse)
def detect(payload: DetectRequest) -> DetectResponse:
    started = time.perf_counter()
    image = decode_image(payload.imageBase64)
    prepared = prepare_image(image)
    detections = infer(prepared)
    elapsed_ms = round((time.perf_counter() - started) * 1000)
    return DetectResponse(
        detections=detections,
        imageWidth=prepared.original_width,
        imageHeight=prepared.original_height,
        latencyMs=elapsed_ms,
        model=ModelMetadata(
            name="YOLOX-Nano",
            version=MODEL_VERSION,
            backend="onnxruntime",
            inputSize=INPUT_SIZE,
        ),
    )
