#!/usr/bin/env python3

import os

import torch.nn as nn

from yolox.exp import Exp as BaseExp


class Exp(BaseExp):
    """High-resolution, low-learning-rate refinement of the best Nano checkpoint."""

    def __init__(self):
        super().__init__()
        self.num_classes = 6
        self.depth = 0.33
        self.width = 0.25
        train_input_size = int(os.environ.get("DEVRIDAIM_TRAIN_INPUT_SIZE", "416"))
        test_input_size = int(os.environ.get("DEVRIDAIM_TEST_INPUT_SIZE", "416"))
        self.input_size = (train_input_size, train_input_size)
        self.test_size = (test_input_size, test_input_size)
        train_grid = train_input_size // 32
        self.random_size = (train_grid, train_grid)

        self.data_dir = os.environ.get("DEVRIDAIM_COCO_DIR", "datasets/DevridaimCOCO")
        self.train_ann = "instances_train2017.json"
        self.val_ann = "instances_val2017.json"
        self.test_ann = "instances_test2017.json"
        self.output_dir = os.environ.get("DEVRIDAIM_OUTPUT_DIR", "YOLOX_outputs")
        self.exp_name = "devridaim_yolox_nano_finetune"

        self.seed = 42
        self.max_epoch = int(os.environ.get("DEVRIDAIM_EPOCHS", "10"))
        self.warmup_epochs = 0
        self.no_aug_epochs = 2
        self.eval_interval = 2
        self.print_interval = 20
        self.data_num_workers = int(os.environ.get("DEVRIDAIM_WORKERS", "2"))
        self.basic_lr_per_img = 0.002 / 64.0
        self.min_lr_ratio = 0.10
        self.ema = True
        self.weight_decay = 5e-4
        self.momentum = 0.9

        self.degrees = 5.0
        self.translate = 0.05
        self.scale = (0.80, 1.20)
        self.mosaic_scale = (0.80, 1.20)
        self.shear = 1.0
        self.perspective = 0.0
        self.mosaic_prob = 0.10
        self.enable_mixup = False
        self.mixup_prob = 0.0
        self.hsv_prob = 0.60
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
