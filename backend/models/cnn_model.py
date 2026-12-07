import os
import torch
import torch.nn as nn
import torchvision.models as models
from torchvision import transforms
from PIL import Image
import numpy as np
from backend.config import Config

class GIResNet50(nn.Module):
    def __init__(self, num_classes=8, dropout_rate=0.3):
        super(GIResNet50, self).__init__()
        # Load ResNet50 architecture
        base = models.resnet50(weights=models.ResNet50_Weights.DEFAULT)
        self.conv1 = base.conv1
        self.bn1 = base.bn1
        self.relu = base.relu
        self.maxpool = base.maxpool

        self.layer1 = base.layer1
        self.layer2 = base.layer2
        self.layer3 = base.layer3
        self.layer4 = base.layer4

        self.avgpool = base.avgpool
        self.dropout = nn.Dropout(p=dropout_rate)
        self.fc = nn.Linear(base.fc.in_features, num_classes)
        # Explicit initialization of classification head
        nn.init.xavier_uniform_(self.fc.weight)
        nn.init.constant_(self.fc.bias, 0.0)

    def forward_features(self, x):
        x = self.conv1(x)
        x = self.bn1(x)
        x = self.relu(x)
        x = self.maxpool(x)

        x = self.layer1(x)
        x = self.layer2(x)
        x = self.layer3(x)
        features = self.layer4(x) # Spatial feature map for Grad-CAM
        return features

    def forward(self, x):
        features = self.forward_features(x)
        pooled = self.avgpool(features)
        flat = torch.flatten(pooled, 1)
        dropped = self.dropout(flat)
        out = self.fc(dropped)
        return out, flat

class CNNManager:
    _instance = None

    def __init__(self):
        self.device = torch.device("cpu")
        self.num_classes = len(Config.GI_CATEGORIES)
        self.model = GIResNet50(num_classes=self.num_classes)
        self.model.to(self.device)
        self.model.eval()

        # Preprocessing transform
        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(
                mean=[0.485, 0.456, 0.406],
                std=[0.229, 0.224, 0.225]
            )
        ])

        self.weights_path = os.path.join(Config.SAVED_MODELS_FOLDER, "cnn", "resnet50_gi.pt")
        self._load_or_init_weights()

    def _load_or_init_weights(self):
        os.makedirs(os.path.dirname(self.weights_path), exist_ok=True)
        if os.path.exists(self.weights_path):
            try:
                state_dict = torch.load(self.weights_path, map_location=self.device)
                self.model.load_state_dict(state_dict)
                print("Loaded saved ResNet50 checkpoint.")
            except Exception as e:
                print(f"Warning: could not load checkpoint: {e}")
        else:
            # Save initialized weights
            torch.save(self.model.state_dict(), self.weights_path)

    def preprocess_image(self, pil_image):
        return self.transform(pil_image.convert("RGB")).unsqueeze(0).to(self.device)

    def predict(self, pil_image, mc_samples=5):
        """
        Runs inference with Monte Carlo uncertainty estimation.
        Returns probabilities, predicted_class, embedding, entropy, and uncertainty.
        """
        tensor = self.preprocess_image(pil_image)

        # Deterministic inference
        self.model.eval()
        with torch.no_grad():
            logits, embedding = self.model(tensor)
            probs = torch.softmax(logits, dim=1).cpu().numpy()[0]
            emb_vector = embedding.cpu().numpy()[0]

        # Monte Carlo Dropout for epistemic uncertainty estimation
        self.model.train() # Enable dropout
        mc_probs = []
        with torch.no_grad():
            for _ in range(mc_samples):
                logits_mc, _ = self.model(tensor)
                mc_probs.append(torch.softmax(logits_mc, dim=1).cpu().numpy()[0])
        self.model.eval()

        mc_probs = np.array(mc_probs) # shape: (mc_samples, num_classes)
        pred_variance = np.var(mc_probs, axis=0) # variance per class
        mean_uncertainty = float(np.mean(pred_variance))

        # Shannon entropy
        eps = 1e-9
        shannon_entropy = float(-np.sum(probs * np.log2(probs + eps)))

        top_idx = int(np.argmax(probs))
        predicted_class = Config.GI_CATEGORIES[top_idx]
        confidence = float(probs[top_idx])

        prob_dict = {Config.GI_CATEGORIES[i]: float(probs[i]) for i in range(len(Config.GI_CATEGORIES))}

        return {
            "predicted_class": predicted_class,
            "confidence": confidence,
            "probabilities": prob_dict,
            "embedding": emb_vector,
            "entropy": shannon_entropy,
            "uncertainty": mean_uncertainty
        }

_cnn_manager = None
def get_cnn_manager():
    global _cnn_manager
    if _cnn_manager is None:
        _cnn_manager = CNNManager()
    return _cnn_manager
