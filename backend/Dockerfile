# Backend Dockerfile: Python 3.11 with OpenCV & CUDA support libraries
FROM python:3.11-slim

WORKDIR /app

# Cài đặt các gói hệ thống cần thiết cho OpenCV trong môi trường Debian Bookworm
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libgl1 \
    libglib2.0-0 \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch torchvision && \
    pip install --no-cache-dir -r requirements.txt

ENV POSE_PREVIEW_MODEL=/opt/motionai/pose_landmarker_full.task
RUN curl --fail --location --silent --show-error --retry 3 --max-time 120 --create-dirs \
    --output "$POSE_PREVIEW_MODEL" \
    https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task \
    && echo "5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1  $POSE_PREVIEW_MODEL" | sha256sum -c -

# MediaPipe liên kết với EGL và GLES ngay cả khi chạy Pose Landmarker trên CPU.
RUN apt-get update && apt-get install -y --no-install-recommends libegl1 libgles2 \
    && rm -rf /var/lib/apt/lists/*

COPY . .

# Tạo thư mục storage
RUN mkdir -p storage/uploads storage/outputs storage/coach_samples

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
