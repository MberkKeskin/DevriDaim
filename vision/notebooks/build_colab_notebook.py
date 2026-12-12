#!/usr/bin/env python3
"""Generate the self-contained Devridaim Colab notebook from versioned training sources."""

from __future__ import annotations

import json
import base64
from pathlib import Path


HERE = Path(__file__).resolve().parent
VISION_DIR = HERE.parent
TRAINING_DIR = VISION_DIR / "training"
OUTPUT = HERE / "Devridaim_YOLOX_Nano_V2_Colab.ipynb"


def markdown(source: str) -> dict:
    return {"cell_type": "markdown", "metadata": {}, "source": source.splitlines(keepends=True)}


def code(source: str) -> dict:
    return {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": source.splitlines(keepends=True),
    }


prepare_source = (TRAINING_DIR / "prepare_dataset.py").read_text(encoding="utf-8")
experiment_source = (TRAINING_DIR / "devridaim_yolox_nano.py").read_text(encoding="utf-8")
evaluation_source = (TRAINING_DIR / "evaluate_onnx.py").read_text(encoding="utf-8")
class_map = (VISION_DIR / "service" / "class_map.json").read_text(encoding="utf-8")
hard_negatives_b64 = base64.b64encode(
    (VISION_DIR / "artifacts" / "hard_negatives_v2.zip").read_bytes()
).decode("ascii")


cells = [
    markdown(
        """# Devridaim — Altı Sınıflı Nesne Tespiti V2

Bu çalışma defteri Devridaim'in `plastic_bottle`, `aluminum_can`, `glass`, `paper`,
`organic` ve `battery` sınıfları için YOLOX-Nano eğitir, doğrulama kümesinde üretim
eşiğini seçer, ayrılmış test kümesinde ölçer ve ONNX endpoint modelini dışa aktarır.

Bu V2 eğitiminde sentetik görüntüler varsayılan veri kümesinden çıkarılmıştır. Eğitim
gerçek nesne kutuları, kaynak bazlı sınıf dengesi, %80'den büyük şüpheli kutu filtresi
ve desteklenmeyen görüntülerden oluşan zor negatiflerle yürütülür. Doğrulama; yalnız
mAP ile değil, atık içermeyen görüntülerde yanlış alarm oranıyla birlikte yapılır.
"""
    ),
    markdown(
        """## 1. GPU ve Drive

Colab menüsünde **Çalışma zamanı → Çalışma zamanı türünü değiştir → T4 GPU** seçili
olmalıdır. Model, metrikler, veri kartı ve eğitim kayıtları Google Drive'daki
`Devridaim/model-runs` klasörüne yazılır.
"""
    ),
    code(
        """import os, platform, subprocess, sys, time
from pathlib import Path

RUN_ID = time.strftime('%Y%m%d-%H%M%S')
DRIVE_RUN = Path('/content/Devridaim/model-runs') / RUN_ID
DRIVE_RUN.mkdir(parents=True, exist_ok=True)
print('Python:', sys.version)
print('Platform:', platform.platform())
subprocess.run(['nvidia-smi'], check=True)
print('Çıktı klasörü:', DRIVE_RUN)
"""
    ),
    markdown("## 2. Tekrarlanabilir ortam"),
    code(
        """import subprocess, sys
from pathlib import Path

if not Path('/content/YOLOX/.git').exists():
    subprocess.run(['git', 'clone', '--depth', '1', 'https://github.com/Megvii-BaseDetection/YOLOX.git', '/content/YOLOX'], check=True)
subprocess.run([
    sys.executable, '-m', 'pip', 'install', '-q',
    'loguru', 'thop', 'ninja', 'tabulate', 'pycocotools', 'onnx', 'onnxruntime',
    'onnxsim', 'imagehash', 'tqdm', 'kagglehub', 'pyyaml'
], check=True)
subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '-e', '/content/YOLOX', '--no-deps'], check=True)
"""
    ),
    markdown("## 3. Veri kaynaklarını indir"),
    code(
        """import base64, hashlib, json, shutil, subprocess, sys, tarfile, zipfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import requests
import kagglehub

Path('/content/hard_negatives_v2.zip').write_bytes(base64.b64decode(__HARD_NEGATIVES_B64__))

RAW = Path('/content/devridaim_raw')
RAW.mkdir(exist_ok=True)

def download(url: str, destination: Path, referer: str | None = None) -> Path:
    if destination.exists() and destination.stat().st_size > 0:
        return destination
    headers = {
        'User-Agent': 'Mozilla/5.0 (compatible; Devridaim-Research/1.0)',
        'Accept': 'application/zip, application/octet-stream, */*',
    }
    if referer:
        headers['Referer'] = referer
    with requests.get(url, stream=True, timeout=120, allow_redirects=True, headers=headers) as response:
        response.raise_for_status()
        with destination.open('wb') as handle:
            for chunk in response.iter_content(1024 * 1024):
                if chunk:
                    handle.write(chunk)
    return destination

def download_mendeley_zip(dataset_id: str, version: int, destination: Path) -> Path:
    if destination.exists() and destination.stat().st_size > 0:
        return destination
    page_url = f'https://data.mendeley.com/datasets/{dataset_id}/{version}'
    archive_url = f'https://data.mendeley.com/public-api/zip/{dataset_id}/download/{version}'
    session = requests.Session()
    session.headers.update({
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    })
    session.get(page_url, timeout=60).raise_for_status()
    with session.get(
        archive_url,
        stream=True,
        timeout=120,
        allow_redirects=True,
        headers={'Referer': page_url},
    ) as response:
        response.raise_for_status()
        with destination.open('wb') as handle:
            for chunk in response.iter_content(1024 * 1024):
                if chunk:
                    handle.write(chunk)
    return destination

def extract_zip(archive: Path, destination: Path) -> Path:
    marker = destination / '.complete'
    if not marker.exists():
        destination.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(archive) as zipped:
            destination_resolved = destination.resolve()
            for member in zipped.infolist():
                target = (destination / member.filename).resolve()
                if destination_resolved not in target.parents and target != destination_resolved:
                    raise RuntimeError(f'Güvensiz ZIP yolu: {member.filename}')
            zipped.extractall(destination)
        marker.write_text('ok')
    return destination

def extract_tar(archive: Path, destination: Path) -> Path:
    marker = destination / '.complete'
    if not marker.exists():
        destination.mkdir(parents=True, exist_ok=True)
        with tarfile.open(archive) as packed:
            packed.extractall(destination, filter='data')
        marker.write_text('ok')
    return destination

def sha256_path(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open('rb') as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()

drinking_root = Path(kagglehub.dataset_download('arkadiyhacks/drinking-waste-classification'))
trash_archive = download_mendeley_zip('z732f9pwxt', 1, RAW / 'trash_detection_v1.zip')
trash_root = extract_zip(trash_archive, RAW / 'trash_detection')

# TACO: gerçek, bağlam içindeki atık görüntüleri ve COCO anotasyonları.
taco_root = RAW / 'TACO'
if not (taco_root / '.git').exists():
    subprocess.run(['git', 'clone', '--depth', '1', 'https://github.com/pedropro/TACO.git', str(taco_root)], check=True)
taco_annotations = json.loads((taco_root / 'data' / 'annotations.json').read_text())
def download_taco_image(item: dict) -> str:
    destination = taco_root / 'data' / item['file_name']
    if destination.exists():
        return 'skip'
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_suffix(destination.suffix + '.part')
    try:
        response = requests.get(item['flickr_url'], timeout=60)
        response.raise_for_status()
        temporary.write_bytes(response.content)
        temporary.replace(destination)
        return 'ok'
    except Exception:
        temporary.unlink(missing_ok=True)
        return 'error'
with ThreadPoolExecutor(max_workers=16) as pool:
    taco_results = list(pool.map(download_taco_image, taco_annotations['images']))
print('TACO:', {name: taco_results.count(name) for name in {'ok', 'skip', 'error'}})

# RecyBat24: gerçek silindirik, poşet ve prizmatik pil örnekleri.
recybat_meta = requests.get('https://zenodo.org/api/records/15490523', timeout=60).json()
recybat_file = next(item for item in recybat_meta['files'] if item['key'] == 'recybat24.tar.gz')
recybat_archive = download(recybat_file['links']['self'], RAW / 'recybat24.tar.gz')
recybat_root = extract_tar(recybat_archive, RAW / 'recybat24')

# PlasticVision-BD erişilebilirse gerçek plastik şişe çeşitliliği eklenir.
plastic_vision_root = None
try:
    plastic_archive = download_mendeley_zip('wsxmhf8sgv', 2, RAW / 'plastic_vision_v2.zip')
    plastic_vision_root = extract_zip(plastic_archive, RAW / 'plastic_vision')
except Exception as exc:
    print('PlasticVision indirilemedi; diğer gerçek kaynaklarla devam:', type(exc).__name__, exc)

# Atık içermeyen zor negatifler: kullanıcı arayüzleri + COCO val2017 arka planları.
negative_root = RAW / 'hard_negatives'
negative_root.mkdir(exist_ok=True)
negative_archives = [Path('/content/hard_negatives_v2.zip')]
local_negative_archive = next((path for path in negative_archives if path.exists()), None)
if local_negative_archive:
    extract_zip(local_negative_archive, negative_root)

coco_images_archive = download(
    'http://images.cocodataset.org/zips/val2017.zip', RAW / 'coco_val2017.zip'
)
coco_annotations_archive = download(
    'http://images.cocodataset.org/annotations/annotations_trainval2017.zip',
    RAW / 'coco_annotations.zip',
)
coco_root = extract_zip(coco_images_archive, RAW / 'coco_val2017')
extract_zip(coco_annotations_archive, RAW / 'coco_val2017')
coco_payload = json.loads((coco_root / 'annotations' / 'instances_val2017.json').read_text())
coco_classes = defaultdict(set)
for annotation in coco_payload['annotations']:
    coco_classes[annotation['image_id']].add(annotation['category_id'])
blocked_coco_categories = {
    44, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 64, 84, 86,
}
eligible_coco_images = [
    item for item in coco_payload['images']
    if not (coco_classes[item['id']] & blocked_coco_categories)
]
eligible_coco_images.sort(
    key=lambda item: hashlib.sha256(item['file_name'].encode()).hexdigest()
)
coco_limits = {'train': 1200, 'val': 240, 'test': 240}
coco_cursor = 0
for split, limit in coco_limits.items():
    destination_dir = negative_root / split
    destination_dir.mkdir(parents=True, exist_ok=True)
    selected = eligible_coco_images[coco_cursor:coco_cursor + limit]
    coco_cursor += limit
    for item in selected:
        shutil.copy2(
            coco_root / 'val2017' / item['file_name'],
            destination_dir / f"coco2017_{item['file_name']}",
        )

downloads = {
    'drinking_root': str(drinking_root),
    'trash_zip_sha256': sha256_path(trash_archive),
    'recybat_zip_sha256': sha256_path(recybat_archive),
    'plastic_vision_root': str(plastic_vision_root) if plastic_vision_root else None,
    'negative_images': sum(1 for path in negative_root.rglob('*') if path.suffix.lower() in {'.jpg', '.jpeg', '.png'}),
}
(DRIVE_RUN / 'download_checksums.json').write_text(json.dumps(downloads, indent=2))
downloads
""".replace("__HARD_NEGATIVES_B64__", repr(hard_negatives_b64))
    ),
    markdown(
        """Varsayılan V2 kaynakları:

- Drinking Waste — gerçek telefon görüntüleri, CC0-1.0.
- Trash Detection Dataset — kâğıt/karton, cam ve biyobozunur sahneler, CC BY 4.0.
- TACO — gerçek ortamda, sıkı nesne/segment sınırlarına sahip atık görüntüleri.
- RecyBat24 — gerçek pil görüntüleri ve instance anotasyonları.
- PlasticVision-BD — gerçek plastik şişeler, CC BY 4.0 (erişilebilirse).
- COCO128 ve Devridaim arayüz görselleri — desteklenmeyen nesneler için zor negatifler.

Sentetik Outdoor Waste V2 eğitimine katılmaz. Doğrulama ve test kümeleri de yalnız
gerçek görüntüler ile bağımsız negatiflerden oluşur.
"""
    ),
    markdown("## 4. Sınıf eşleme, doğrulama, tekrar temizleme ve train/val/test ayırımı"),
    code(
        f"""from pathlib import Path

Path('/content/devridaim_training').mkdir(exist_ok=True)
Path('/content/devridaim_training/prepare_dataset.py').write_text({prepare_source!r}, encoding='utf-8')
Path('/content/devridaim_training/devridaim_yolox_nano.py').write_text({experiment_source!r}, encoding='utf-8')
Path('/content/devridaim_training/evaluate_onnx.py').write_text({evaluation_source!r}, encoding='utf-8')
Path('/content/devridaim_training/class_map.json').write_text({class_map!r}, encoding='utf-8')
"""
    ),
    code(
        """import subprocess, sys

COCO_ROOT = Path('/content/DevridaimCOCO_V2')
if COCO_ROOT.exists():
    shutil.rmtree(COCO_ROOT)
prepare_command = [
    sys.executable, '/content/devridaim_training/prepare_dataset.py',
    '--drinking-root', str(drinking_root),
    '--trash-root', str(trash_root),
    '--taco-root', str(taco_root),
    '--recybat-root', str(recybat_root),
    '--negative-root', str(negative_root),
    '--max-images-per-source-class', '1200',
    '--max-negative-images', '1200',
    '--output', str(COCO_ROOT),
]
if plastic_vision_root:
    prepare_command.extend(['--plastic-vision-root', str(plastic_vision_root)])
subprocess.run(prepare_command, check=True)

data_card = json.loads((COCO_ROOT / 'data_card.json').read_text())
shutil.copy2(COCO_ROOT / 'data_card.json', DRIVE_RUN / 'data_card.json')
shutil.copy2(COCO_ROOT / 'manifest.jsonl', DRIVE_RUN / 'manifest.jsonl')
shutil.copy2(COCO_ROOT / 'class_map.json', DRIVE_RUN / 'class_map.json')
print(json.dumps(data_card, indent=2, ensure_ascii=False))
"""
    ),
    markdown("## 5. YOLOX-Nano eğitimi"),
    code(
        """import os, re, subprocess, sys, torch
from pathlib import Path

PRETRAINED = Path('/content/yolox_nano.pth')
download('https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_nano.pth', PRETRAINED)

gpu_gb = torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
BATCH_SIZE = 32 if gpu_gb >= 14 else 16 if gpu_gb >= 8 else 8
os.environ['DEVRIDAIM_COCO_DIR'] = str(COCO_ROOT)
os.environ['DEVRIDAIM_OUTPUT_DIR'] = str(DRIVE_RUN / 'training')
os.environ['DEVRIDAIM_EPOCHS'] = '30'
os.environ['DEVRIDAIM_WORKERS'] = '2'
os.environ['DEVRIDAIM_TRAIN_INPUT_SIZE'] = '320'
os.environ['DEVRIDAIM_TEST_INPUT_SIZE'] = '416'

train_command = [
    sys.executable, 'tools/train.py',
    '-f', '/content/devridaim_training/devridaim_yolox_nano.py',
    '-d', '1', '-b', str(BATCH_SIZE), '--fp16', '-c', str(PRETRAINED),
]
print('Batch:', BATCH_SIZE, '| GPU GB:', round(gpu_gb, 1))
subprocess.run(train_command, cwd='/content/YOLOX', check=True, env=os.environ.copy())
"""
    ),
    markdown("## 6. En iyi checkpoint'i ayrılmış test kümesinde ölç ve ONNX'e aktar"),
    code(
        """import onnx, shutil, subprocess, sys

TRAIN_DIR = DRIVE_RUN / 'training' / 'devridaim_yolox_nano'
BEST_CHECKPOINT = TRAIN_DIR / 'best_ckpt.pth'
ONNX_PATH = DRIVE_RUN / 'devridaim_yolox_nano.onnx'
LOCAL_ONNX_PATH = Path('/content/devridaim_yolox_nano.onnx')
assert BEST_CHECKPOINT.exists(), f'Checkpoint bulunamadı: {BEST_CHECKPOINT}'

# Ayrılmış test kümesi: eğitim veya eşik seçimi için kullanılmaz.
subprocess.run([
    sys.executable, 'tools/eval.py',
    '-f', '/content/devridaim_training/devridaim_yolox_nano.py',
    '-c', str(BEST_CHECKPOINT), '-b', str(BATCH_SIZE), '-d', '1', '--fp16', '--test',
], cwd='/content/YOLOX', check=True, env=os.environ.copy())

# YOLOX'un eski dışa aktarma betiğini Colab'ın güncel PyTorch sürümüyle uyumlu hale getir.
export_script = Path('/content/YOLOX/tools/export_onnx.py')
export_source = export_script.read_text(encoding='utf-8')
export_source = export_source.replace(
    'torch.load(ckpt_file, map_location="cpu")',
    'torch.load(ckpt_file, map_location="cpu", weights_only=False)',
)
export_source = export_source.replace('torch.onnx._export(', 'torch.onnx.export(')
if 'dynamo=False,' not in export_source:
    export_source = export_source.replace(
        '        opset_version=args.opset,\\n',
        '        opset_version=args.opset,\\n        dynamo=False,\\n',
    )
export_script.write_text(export_source, encoding='utf-8')

subprocess.run([
    sys.executable, 'tools/export_onnx.py',
    '-f', '/content/devridaim_training/devridaim_yolox_nano.py',
    '-c', str(BEST_CHECKPOINT), '--output-name', str(LOCAL_ONNX_PATH), '-o', '13', '--no-onnxsim',
], cwd='/content/YOLOX', check=True, env=os.environ.copy())
shutil.copy2(LOCAL_ONNX_PATH, ONNX_PATH)
onnx.checker.check_model(onnx.load(str(ONNX_PATH)))
print('ONNX doğrulandı:', ONNX_PATH, ONNX_PATH.stat().st_size / 1024 / 1024, 'MB')
"""
    ),
    markdown("## 7. Üretim eşiği, sınıf bazlı metrik ve CPU gecikmesi"),
    code(
        """METRICS_PATH = DRIVE_RUN / 'metrics.json'
subprocess.run([
    sys.executable, '/content/devridaim_training/evaluate_onnx.py',
    '--model', str(ONNX_PATH), '--coco-root', str(COCO_ROOT),
    '--output', str(METRICS_PATH), '--input-size', '416',
], check=True)

metrics = json.loads(METRICS_PATH.read_text())
print('Sınıf bazlı üretim eşikleri:', metrics['selected_class_thresholds'])
print('Test mAP50-95:', metrics['test']['coco']['map_50_95'])
print('Test mAP50:', metrics['test']['coco']['map_50'])
print('Negatif test yanlış alarm oranı:', metrics['test']['selected_threshold']['negative_image_false_positive_rate'])
print('CPU p50 / p95 ms:', metrics['cpu_latency'].get('p50_ms'), metrics['cpu_latency'].get('p95_ms'))
print(json.dumps(metrics['test']['selected_threshold']['per_class'], indent=2))
"""
    ),
    markdown("## 8. Teslim paketini oluştur"),
    code(
        """import json, shutil, zipfile

class_thresholds = metrics['selected_class_thresholds']
model_card = f'''# Devridaim YOLOX-Nano Model Kartı

- Sınıflar: {', '.join(metrics['class_order'])}
- Girdi: 416×416, letterbox, BGR float32 (0–255)
- Sınıf bazlı üretim eşikleri: {json.dumps(class_thresholds, ensure_ascii=False)}
- En güçlü ve ikinci sınıf arasında gereken en az güven farkı: 0.08
- NMS IoU eşiği: 0.45
- Maksimum kutu alanı: görüntünün %85'i
- Test mAP50-95: {metrics['test']['coco']['map_50_95']:.4f}
- Test mAP50: {metrics['test']['coco']['map_50']:.4f}
- Negatif test yanlış alarm oranı: {metrics['test']['selected_threshold']['negative_image_false_positive_rate']:.4f}
- CPU p50/p95: {metrics['cpu_latency'].get('p50_ms', 0):.1f}/{metrics['cpu_latency'].get('p95_ms', 0):.1f} ms

V2 varsayılan eğitiminde sentetik görüntü kullanılmaz. Model desteklenmeyen nesneler için
zor negatiflerle eğitilmiştir; yine de düşük güvenli sonuç üretmek yerine sonuçsuz kalması
beklenir. Belediye kuralı veya tehlikeli atık kararı vermez.
'''
MODEL_CARD_PATH = DRIVE_RUN / 'MODEL_CARD.md'
TRAINING_CONFIG_PATH = DRIVE_RUN / 'training_config.py'
CLASS_MAP_OUT = DRIVE_RUN / 'class_map.json'
PRODUCTION_CONFIG_PATH = DRIVE_RUN / 'production_config.json'
MODEL_CARD_PATH.write_text(model_card, encoding='utf-8')
PRODUCTION_CONFIG_PATH.write_text(json.dumps({
    'classThresholds': class_thresholds,
    'minimumClassMargin': 0.08,
    'nmsThreshold': 0.45,
    'maxBoxAreaRatio': 0.85,
    'modelVersion': RUN_ID,
}, indent=2), encoding='utf-8')
shutil.copy2('/content/devridaim_training/devridaim_yolox_nano.py', TRAINING_CONFIG_PATH)
shutil.copy2('/content/devridaim_training/class_map.json', CLASS_MAP_OUT)

BUNDLE_PATH = DRIVE_RUN / 'devridaim_model_bundle.zip'
with zipfile.ZipFile(BUNDLE_PATH, 'w', compression=zipfile.ZIP_DEFLATED) as bundle:
    for path in [
        ONNX_PATH,
        METRICS_PATH,
        MODEL_CARD_PATH,
        TRAINING_CONFIG_PATH,
        CLASS_MAP_OUT,
        PRODUCTION_CONFIG_PATH,
        DRIVE_RUN / 'data_card.json',
    ]:
        if path.exists():
            bundle.write(path, arcname=path.name)

print('Tamamlandı:', BUNDLE_PATH, round(BUNDLE_PATH.stat().st_size / 1024 / 1024, 2), 'MB')
print('Endpoint için model:', ONNX_PATH)
from google.colab import files
files.download(str(BUNDLE_PATH))
"""
    ),
]


notebook = {
    "cells": cells,
    "metadata": {
        "accelerator": "GPU",
        "colab": {"name": "Devridaim_YOLOX_Nano_V2_Colab.ipynb", "provenance": []},
        "kernelspec": {"display_name": "Python 3", "name": "python3"},
        "language_info": {"name": "python"},
    },
    "nbformat": 4,
    "nbformat_minor": 5,
}

OUTPUT.write_text(json.dumps(notebook, ensure_ascii=False, indent=1), encoding="utf-8")
print(OUTPUT)
