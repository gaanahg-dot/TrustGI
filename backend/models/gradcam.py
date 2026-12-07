import os
import torch
import torch.nn.functional as F
import numpy as np
import cv2
from PIL import Image

class GradCAM:
    def __init__(self, cnn_manager):
        self.cnn_manager = cnn_manager
        self.model = cnn_manager.model
        self.gradients = None
        self.activations = None

        # Register hooks on layer4 of ResNet50
        target_layer = self.model.layer4
        target_layer.register_forward_hook(self._forward_hook)
        target_layer.register_full_backward_hook(self._backward_hook)

    def _forward_hook(self, module, input, output):
        self.activations = output

    def _backward_hook(self, module, grad_input, grad_output):
        self.gradients = grad_output[0]

    def generate_cam(self, pil_image, target_class_index=None):
        self.model.eval()
        tensor = self.cnn_manager.preprocess_image(pil_image)
        tensor.requires_grad = True

        logits, _ = self.model(tensor)
        if target_class_index is None:
            target_class_index = torch.argmax(logits, dim=1).item()

        score = logits[0, target_class_index]
        self.model.zero_grad()
        score.backward(retain_graph=True)

        gradients = self.gradients.cpu().data.numpy()[0] # (2048, H, W)
        activations = self.activations.cpu().data.numpy()[0] # (2048, H, W)

        # Global average pooling of gradients as importance weights
        weights = np.mean(gradients, axis=(1, 2)) # (2048,)

        # Weighted sum of activations
        cam = np.zeros(activations.shape[1:], dtype=np.float32)
        for i, w in enumerate(weights):
            cam += w * activations[i, :, :]

        # Apply ReLU
        cam = np.maximum(cam, 0)

        # Normalize between 0 and 1
        if np.max(cam) > 0:
            cam = cam / np.max(cam)
        else:
            cam = np.zeros_like(cam)

        # Resize to original image size
        orig_w, orig_h = pil_image.size
        cam_resized = cv2.resize(cam, (orig_w, orig_h))

        # Create colormap overlay
        heatmap = cv2.applyColorMap(np.uint8(255 * cam_resized), cv2.COLORMAP_JET)
        heatmap = cv2.cvtColor(heatmap, cv2.COLOR_BGR2RGB)

        orig_np = np.array(pil_image.convert("RGB"))
        overlay = np.uint8(0.6 * orig_np + 0.4 * heatmap)

        return {
            "target_class_idx": target_class_index,
            "heatmap": heatmap,
            "overlay": overlay,
            "cam_raw": cam_resized
        }

_gradcam = None
def get_gradcam(cnn_manager):
    global _gradcam
    if _gradcam is None:
        _gradcam = GradCAM(cnn_manager)
    return _gradcam
