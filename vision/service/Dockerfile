FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY service/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY service /app/service
COPY models /app/models

ENV DEVRIDAIM_MODEL_PATH=/app/models/devridaim_yolox_nano.onnx \
    DEVRIDAIM_CLASS_MAP=/app/service/class_map.json \
    DEVRIDAIM_INPUT_SIZE=416

EXPOSE 8000
CMD ["uvicorn", "service.app:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
