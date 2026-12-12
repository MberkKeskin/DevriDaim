#!/usr/bin/env python3

import os

import torch.nn as nn

from yolox.exp import Exp as BaseExp


class Exp(BaseExp):
    def __init__(self):
        super().__init__()
        self.num_classes = 6
        self.depth = 0.33
        self.width = 0.25
        train_input_size = int(os.environ.get("DEVRIDAIM_TRAIN_INPUT_SIZE", "320"))
        test_input_size = int(os.environ.get("DEVRIDAIM_TEST_INPUT_SIZE", "416"))
        self.input_size = (train_input_size, train_input_size)
        self.test_size = (test_input_size, test_input_size)
        # Eğitimde sabit 320 girdi T4 süresini düşürür; doğrulama, ONNX dışa
        # aktarımı ve üretim 416 kalır. YOLOX tamamen evrişimli olduğundan aynı
        # ağırlıklar daha yüksek çözünürlükte test edilebilir.
        train_grid = train_input_size // 32
        self.random_size = (train_grid, train_grid)

        self.data_dir = os.environ.get("DEVRIDAIM_COCO_DIR", "datasets/DevridaimCOCO")
        self.train_ann = "instances_train2017.json"
        self.val_ann = "instances_val2017.json"
        self.test_ann = "instances_test2017.json"
        self.output_dir = os.environ.get("DEVRIDAIM_OUTPUT_DIR", "YOLOX_outputs")
        self.exp_name = "devridaim_yolox_nano"

        self.seed = 42
        self.max_epoch = int(os.environ.get("DEVRIDAIM_EPOCHS", "30"))
        self.warmup_epochs = 1
        self.no_aug_epochs = 2
        self.eval_interval = 5
        self.print_interval = 20
        self.data_num_workers = int(os.environ.get("DEVRIDAIM_WORKERS", "2"))
        self.basic_lr_per_img = 0.01 / 64.0
        self.min_lr_ratio = 0.05
        self.ema = True
        self.weight_decay = 5e-4
        self.momentum = 0.9

        # Conservative augmentations for a tiny model. Validation and test images are untouched.
        self.degrees = 8.0
        self.translate = 0.08
        self.scale = (0.65, 1.35)
        self.mosaic_scale = (0.65, 1.35)
        self.shear = 1.5
        self.perspective = 0.0
        self.mosaic_prob = 0.35
        self.enable_mixup = True
        self.mixup_prob = 0.10
        self.mixup_scale = (0.85, 1.15)
        self.hsv_prob = 0.80
        self.flip_prob = 0.50

        self.test_conf = 0.001
        self.nmsthre = 0.65

    def get_model(self, sublinear=False):
        def init_yolo(module):
            for layer in module.modules():
                if isinstance(layer, nn.BatchNorm2d):
                    layer.eps = 1e-3
                    layer.momentum = 0.03

        if "model" not in self.__dict__:
            from yolox.models import YOLOPAFPN, YOLOX, YOLOXHead

            in_channels = [256, 512, 1024]
            backbone = YOLOPAFPN(
                self.depth,
                self.width,
                in_channels=in_channels,
                act=self.act,
                depthwise=True,
            )
            head = YOLOXHead(
                self.num_classes,
                self.width,
                in_channels=in_channels,
                act=self.act,
                depthwise=True,
            )
            self.model = YOLOX(backbone, head)

        self.model.apply(init_yolo)
        self.model.head.initialize_biases(1e-2)
        return self.model
