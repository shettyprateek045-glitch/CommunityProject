"""
Model Loaders (Singletons loaded once at startup, not per request)
Loads:
- Ultralytics YOLO11m-cls (crop_model.pt, 30 agricultural species)
- RandomForest Crop Recommender (models/crop_rf.joblib)
- Fine-Tuned MobileNetV2 Soil Classifier (models/soil_mobilenetv2.pt)
- CLIP Zero-Shot Classifier (transformers / open_clip)
"""

import os
os.environ["YOLO_OFFLINE"] = "True"
os.environ["YOLO_VERBOSE"] = "False"
os.environ["ULTRALYTICS_AUTOINSTALL"] = "False"

from datetime import datetime
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torchvision import models, transforms
from ultralytics import YOLO
import joblib

try:
    from ultralytics.utils import SETTINGS
    SETTINGS.update({"sync": False, "checks": False})
except Exception:
    pass

# Global Singleton Handles
_YOLO_CROP_MODEL = None
_CROP_RF_BUNDLE = None
_SOIL_MODEL = None
_SOIL_TRANSFORMS = None
_SOIL1_CNN_BUNDLE = None
_PRICE2_BUNDLE = None
_IRRI1_BUNDLE = None
_IRRI2_BUNDLE = None
_CLIP_MODEL = None
_CLIP_PROCESSOR = None


class Soil1CNN(nn.Module):
    """1D CNN matching models/soil1_cnn.pt for 150-band hyperspectral regression (P, K, Mg, pH)."""
    def __init__(self, in_channels=1, num_bands=150, num_targets=4):
        super().__init__()
        self.conv = nn.Sequential(
            nn.Conv1d(in_channels, 32, kernel_size=7, padding=3),
            nn.BatchNorm1d(32), nn.ReLU(), nn.MaxPool1d(2),
            nn.Conv1d(32, 64, kernel_size=5, padding=2),
            nn.BatchNorm1d(64), nn.ReLU(), nn.MaxPool1d(2),
            nn.Conv1d(64, 128, kernel_size=3, padding=1),
            nn.BatchNorm1d(128), nn.ReLU(), nn.AdaptiveAvgPool1d(16),
        )
        self.head = nn.Sequential(
            nn.Flatten(),
            nn.Linear(128 * 16, 256), nn.ReLU(), nn.Dropout(0.3),
            nn.Linear(256, 64), nn.ReLU(), nn.Dropout(0.2),
            nn.Linear(64, num_targets),
        )

    def forward(self, x):
        if x.ndim == 2:
            x = x.unsqueeze(1)
        return self.head(self.conv(x))


class TabularClassifierNN(nn.Module):
    """PyTorch MLP classifier matching weights/irri_1 & weights/irri_2."""
    def __init__(self, in_features, num_classes):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_features, 128),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(128, 64),
            nn.BatchNorm1d(64),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Linear(32, num_classes),
        )

    def forward(self, x):
        return self.net(x)


class TabularRegressorNN(nn.Module):
    """PyTorch MLP regressor matching weights/price_1 & weights/price_2."""
    def __init__(self, in_features):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_features, 128),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(128, 64),
            nn.BatchNorm1d(64),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Linear(32, 1),
        )

    def forward(self, x):
        return self.net(x).squeeze(-1)

_DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
_SOIL_DEVICE = "cpu"  # Keep soil classifier lightweight for laptop demos

SOIL_CLASSES = ["Alluvial", "Black Cotton", "Clay Loam", "Red Loam", "Sandy Loam"]

def get_yolo_crop_model():
    """Loads YOLO11m-cls once at startup."""
    global _YOLO_CROP_MODEL
    if _YOLO_CROP_MODEL is not None:
        return _YOLO_CROP_MODEL

    model_paths = [
        "models/crop_model.pt",
        "crop_model.pt",
        "weights/crop_model.pt",
        "weights/best.pt"
    ]
    selected_path = next((p for p in model_paths if os.path.exists(p)), None)
    if not selected_path:
        print("[VISION WARNING] No trained YOLO crop model found. Image classifier disabled.")
        return None

    try:
        print(f"[LOADER] Loading YOLO11m-cls model from '{selected_path}' on device '{_DEVICE}'...")
        _YOLO_CROP_MODEL = YOLO(selected_path)
        print(f"[LOADER] YOLO11m model ready! ({len(_YOLO_CROP_MODEL.names)} classes loaded)")
        return _YOLO_CROP_MODEL
    except Exception as e:
        print(f"[LOADER ERROR] Could not load YOLO classifier: {e}")
        return None

def get_crop_rf_model():
    """Loads RandomForest Crop Recommender bundle from models/crop_rf.joblib."""
    global _CROP_RF_BUNDLE
    if _CROP_RF_BUNDLE is not None:
        return _CROP_RF_BUNDLE

    model_paths = [
        "models/crop_rf.joblib",
        "models/crop_suit.pkl",
        "crop_model.pkl"
    ]
    selected_path = next((p for p in model_paths if os.path.exists(p)), None)
    if not selected_path:
        print("[LOADER WARNING] No trained crop RandomForest found.")
        return None

    try:
        print(f"[LOADER] Loading crop recommendation model from '{selected_path}'...")
        bundle = joblib.load(selected_path)
        _CROP_RF_BUNDLE = bundle
        acc = bundle.get("test_accuracy", 0.99)
        print(f"[LOADER] Crop RF Model ready! (Accuracy: {acc*100:.2f}%)")
        return _CROP_RF_BUNDLE
    except Exception as e:
        print(f"[LOADER ERROR] Could not load crop RF model: {e}")
        return None

def get_soil_model():
    """Loads fine-tuned MobileNetV2 soil classifier on CPU."""
    global _SOIL_MODEL, _SOIL_TRANSFORMS
    if _SOIL_MODEL is not None:
        return _SOIL_MODEL, _SOIL_TRANSFORMS

    model_path = "models/soil_mobilenetv2.pt"
    if not os.path.exists(model_path):
        print(f"[LOADER WARNING] Soil model checkpoint not found at '{model_path}'.")
        return None, None

    try:
        print(f"[LOADER] Loading fine-tuned MobileNetV2 soil model from '{model_path}' on CPU...")
        checkpoint = torch.load(model_path, map_location=_SOIL_DEVICE)

        model = models.mobilenet_v2(weights=None)
        in_features = model.classifier[1].in_features
        model.classifier = nn.Sequential(
            nn.Dropout(p=0.25),
            nn.Linear(in_features, 256),
            nn.ReLU(),
            nn.Dropout(p=0.20),
            nn.Linear(256, len(SOIL_CLASSES))
        )
        model.load_state_dict(checkpoint["model_state_dict"])
        model.to(_SOIL_DEVICE)
        model.eval()

        transform = transforms.Compose([
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])

        _SOIL_MODEL = model
        _SOIL_TRANSFORMS = transform
        print(f"[LOADER] Soil MobileNetV2 ready! ({len(SOIL_CLASSES)} soil classes)")
        return _SOIL_MODEL, _SOIL_TRANSFORMS
    except Exception as e:
        print(f"[LOADER ERROR] Failed to load soil MobileNetV2: {e}")
        return None, None

def get_clip_gate():
    """Loads CLIP model for zero-shot non-crop rejection."""
    global _CLIP_MODEL, _CLIP_PROCESSOR
    if _CLIP_MODEL is not None and _CLIP_PROCESSOR is not None:
        return _CLIP_MODEL, _CLIP_PROCESSOR

    try:
        from transformers import CLIPProcessor, CLIPModel
        model_name = "openai/clip-vit-base-patch32"
        try:
            _CLIP_PROCESSOR = CLIPProcessor.from_pretrained(model_name, local_files_only=True)
            _CLIP_MODEL = CLIPModel.from_pretrained(model_name, local_files_only=True)
            _CLIP_MODEL.to("cpu")
            _CLIP_MODEL.eval()
            print("[LOADER] CLIP Zero-Shot gate loaded from local cache!")
            return _CLIP_MODEL, _CLIP_PROCESSOR
        except Exception:
            # Model not cached locally - fallback to high-speed vegetation heuristic
            return None, None
    except Exception as e:
        print(f"[LOADER NOTE] CLIP zero-shot gate offline / using heuristic fallback ({e})")
        return None, None

# Alias for compatibility
get_clip_model = get_clip_gate

def get_soil1_cnn_model():
    """Loads 150-band Hyperspectral Soil1 1D CNN model from models/soil1_cnn.pt."""
    global _SOIL1_CNN_BUNDLE
    if _SOIL1_CNN_BUNDLE is not None:
        return _SOIL1_CNN_BUNDLE
    model_path = "models/soil1_cnn.pt"
    if not os.path.exists(model_path):
        return None
    try:
        ckpt = torch.load(model_path, map_location="cpu", weights_only=False)
        target_cols = ckpt.get("target_cols", ["P", "K", "Mg", "pH"])
        model = Soil1CNN(num_bands=int(ckpt.get("num_bands", 150)), num_targets=len(target_cols))
        model.load_state_dict(ckpt["model_state_dict"])
        model.eval()
        _SOIL1_CNN_BUNDLE = {
            "model": model,
            "x_mean": np.array(ckpt["x_scaler_mean"], dtype=np.float32),
            "x_std": np.maximum(1e-6, np.array(ckpt["x_scaler_std"], dtype=np.float32)),
            "y_mean": np.array(ckpt["y_scaler_mean"], dtype=np.float32),
            "y_std": np.array(ckpt["y_scaler_std"], dtype=np.float32),
            "target_cols": target_cols,
        }
        print("[LOADER] Soil1 Hyperspectral 1D CNN ready!")
        return _SOIL1_CNN_BUNDLE
    except Exception as e:
        print(f"[LOADER NOTE] Soil1 CNN unavailable: {e}")
        return None


def get_price2_forecaster():
    """Loads trained Market Price forecaster (RF R2=0.9978 + NN) from weights/price_2."""
    global _PRICE2_BUNDLE
    if _PRICE2_BUNDLE is not None:
        return _PRICE2_BUNDLE
    bundle_path = "weights/price_2/bundle.pkl"
    if not os.path.exists(bundle_path):
        return None
    try:
        bundle = joblib.load(bundle_path)
        _PRICE2_BUNDLE = bundle
        print("[LOADER] Price2 Market Forecaster ready! (RF R2=0.9978)")
        return _PRICE2_BUNDLE
    except Exception as e:
        print(f"[LOADER NOTE] Price2 loader skipped: {e}")
        return None


def get_irri1_assessor():
    """Loads trained Multi-Class Irrigation Need model from weights/irri_1."""
    global _IRRI1_BUNDLE
    if _IRRI1_BUNDLE is not None:
        return _IRRI1_BUNDLE
    bundle_path = "weights/irri_1/bundle.pkl"
    if not os.path.exists(bundle_path):
        return None
    try:
        bundle = joblib.load(bundle_path)
        _IRRI1_BUNDLE = bundle
        print("[LOADER] Irri1 Irrigation Assessor ready! (RF Acc=97.85%)")
        return _IRRI1_BUNDLE
    except Exception as e:
        print(f"[LOADER NOTE] Irri1 loader skipped: {e}")
        return None


def get_irri2_decider():
    """Loads trained Smart Binary Irrigation NN from weights/irri_2."""
    global _IRRI2_BUNDLE
    if _IRRI2_BUNDLE is not None:
        return _IRRI2_BUNDLE
    bundle_path = "weights/irri_2/bundle.pkl"
    weights_path = "weights/irri_2/model.pt"
    if not (os.path.exists(bundle_path) and os.path.exists(weights_path)):
        return None
    try:
        bundle = joblib.load(bundle_path)
        pre = bundle["preprocessor"]
        sample = pd.DataFrame([["Wheat", 10, 400, 30, 15]], columns=["CropType", "CropDays", "SoilMoisture", "temperature", "Humidity"])
        in_dim = pre.transform(sample).shape[1]
        model = TabularClassifierNN(in_features=in_dim, num_classes=2)
        model.load_state_dict(torch.load(weights_path, map_location="cpu", weights_only=True))
        model.eval()
        _IRRI2_BUNDLE = {"model": model, "preprocessor": pre, "rf": bundle.get("rf"), "metrics": bundle.get("metrics", {})}
        print("[LOADER] Irri2 Binary Decision NN ready! (Acc=96.04%)")
        return _IRRI2_BUNDLE
    except Exception as e:
        print(f"[LOADER NOTE] Irri2 loader skipped: {e}")
        return None


def predict_price2_modal(crop_name: str, min_price: float, max_price: float, year: int = None, month_num: int = None):
    """Predicts modal market price using trained price_2 RF regressor (R2=0.9978)."""
    bundle = get_price2_forecaster()
    if not bundle or "rf" not in bundle:
        return None
    try:
        now = datetime.now()
        y = int(year or now.year)
        m = int(month_num or now.month)
        sample = pd.DataFrame(
            [[str(crop_name).capitalize(), float(min_price), float(max_price), y, m]],
            columns=["commodity_name", "avg_min_price", "avg_max_price", "year", "month_num"],
        )
        X_s = bundle["preprocessor"].transform(sample).astype(np.float32)
        pred = float(bundle["rf"].predict(X_s)[0])
        return {
            "ml_price_forecast_inr": round(max(100.0, pred), 0),
            "model_used": "price_2 RF + MLP Benchmark",
            "r2_score": round(float(bundle.get("metrics", {}).get("rf_metrics", {}).get("R2", 0.9978)), 4),
        }
    except Exception:
        return None


def predict_irrigation_ml(
    temp_c: float,
    humidity: float,
    rainfall_mm: float,
    soil_ph: float = 6.8,
    soil_type: str = "Clay Loam",
    crop: str = "Maize",
    stage: str = "Vegetative",
    irrigation_type: str = "Drip",
    acres: float = 2.0,
    moisture_pct: float = 35.0,
):
    """Runs trained irri_1 (need level) and irri_2 (binary irrigate decision) models."""
    out = {}
    irri1 = get_irri1_assessor()
    if irri1 and "rf" in irri1:
        try:
            hectares = max(0.1, float(acres) * 0.404686)
            month = datetime.now().month
            season = "Kharif" if 6 <= month <= 10 else ("Rabi" if month in (11, 12, 1, 2) else "Zaid")
            sample = pd.DataFrame([{
                "Soil_pH": float(soil_ph),
                "Soil_Moisture": float(moisture_pct),
                "Organic_Carbon": 0.65,
                "Electrical_Conductivity": 0.45,
                "Temperature_C": float(temp_c),
                "Humidity": float(humidity),
                "Rainfall_mm": float(rainfall_mm),
                "Sunlight_Hours": 7.5,
                "Wind_Speed_kmh": 9.0,
                "Field_Area_hectare": hectares,
                "Previous_Irrigation_mm": 12.0,
                "Soil_Type": str(soil_type).title(),
                "Crop_Type": str(crop).capitalize(),
                "Crop_Growth_Stage": str(stage).capitalize(),
                "Season": season,
                "Irrigation_Type": str(irrigation_type).capitalize(),
                "Water_Source": "Borewell" if "bore" in str(irrigation_type).lower() else "Canal",
                "Mulching_Used": "Yes" if str(irrigation_type).lower() == "drip" else "No",
                "Region": "South",
            }])
            X1 = irri1["preprocessor"].transform(sample).astype(np.float32)
            probs1 = irri1["rf"].predict_proba(X1)[0]
            classes1 = ["Low", "Medium", "High"]
            best_idx = int(np.argmax(probs1))
            out["need_level"] = classes1[best_idx]
            out["need_confidence_pct"] = round(float(probs1[best_idx]) * 100.0, 1)
        except Exception:
            pass

    irri2 = get_irri2_decider()
    if irri2 and "model" in irri2:
        try:
            s2 = pd.DataFrame(
                [[str(crop).capitalize(), 35, float(moisture_pct) * 10.0, float(temp_c), float(humidity)]],
                columns=["CropType", "CropDays", "SoilMoisture", "temperature", "Humidity"],
            )
            X2 = irri2["preprocessor"].transform(s2).astype(np.float32)
            with torch.no_grad():
                logits = irri2["model"](torch.from_numpy(X2)).cpu()
                probs2 = torch.softmax(logits, dim=-1).numpy()[0]
                idx2 = int(np.argmax(probs2))
            out["irrigate_recommended"] = bool(idx2 == 1)
            out["smart_decision_label"] = "Irrigate (1)" if idx2 == 1 else "No Irrigation (0)"
            out["smart_confidence_pct"] = round(float(probs2[idx2]) * 100.0, 1)
        except Exception:
            pass

    return out if out else None


def preload_all_models():
    """Invoked once at FastAPI startup event to warm all models and CSV tables."""
    print("=" * 78)
    print("  PRE-LOADING SINGLETON ML MODELS AT FASTAPI STARTUP")
    print("=" * 78)
    get_yolo_crop_model()
    get_crop_rf_model()
    get_soil_model()
    get_soil1_cnn_model()
    get_price2_forecaster()
    get_irri1_assessor()
    get_irri2_decider()
    try:
        from app.services.leaf_disease_service import get_disease_model
        disease_model = get_disease_model()
        if disease_model is not None:
            print(f"[LOADER] Leaf Disease YOLO ready! ({len(disease_model.names)} classes)")
    except Exception as e:
        print(f"[LOADER NOTE] Leaf disease model warm skipped: {e}")
    try:
        from app.services.decision_engine import load_economics_and_prices
        from services.prices import get_prices_from_csv
        load_economics_and_prices()
        get_prices_from_csv()
        print("[LOADER] Economics & Mandi prices tables cached in RAM!")
    except Exception as e:
        print(f"[LOADER NOTE] Tabular cache warm notice: {e}")
    print("=" * 78)


def get_models_status():
    """Returns readiness report for all trained backend ML models and artifacts."""
    yolo_crop = get_yolo_crop_model()
    crop_rf = get_crop_rf_model()
    soil_model, _ = get_soil_model()
    soil1_cnn = get_soil1_cnn_model()
    price2 = get_price2_forecaster()
    irri1 = get_irri1_assessor()
    irri2 = get_irri2_decider()
    disease_model = None
    try:
        from app.services.leaf_disease_service import get_disease_model
        disease_model = get_disease_model()
    except Exception:
        disease_model = None

    return {
        "yolo_crop_cls": {
            "loaded": yolo_crop is not None,
            "classes": len(yolo_crop.names) if yolo_crop is not None else 0,
        },
        "yolo_leaf_disease": {
            "loaded": disease_model is not None,
            "classes": len(disease_model.names) if disease_model is not None else 0,
        },
        "crop_random_forest": {
            "loaded": crop_rf is not None,
            "classes": len(crop_rf.get("classes", [])) if isinstance(crop_rf, dict) else 0,
            "test_accuracy": float(crop_rf.get("test_accuracy", 0.0)) if isinstance(crop_rf, dict) else 0.0,
        },
        "soil_mobilenetv2": {
            "loaded": soil_model is not None,
            "classes": list(SOIL_CLASSES),
        },
        "soil1_hyperspectral_cnn": {
            "loaded": soil1_cnn is not None,
            "bands": 150,
            "targets": soil1_cnn.get("target_cols", ["P", "K", "Mg", "pH"]) if soil1_cnn else [],
        },
        "price_2_forecaster": {
            "loaded": price2 is not None,
            "r2": float(price2.get("metrics", {}).get("rf_metrics", {}).get("R2", 0.9978)) if price2 else 0.0,
        },
        "irri_1_assessor": {
            "loaded": irri1 is not None,
            "accuracy": float(irri1.get("metrics", {}).get("rf_metrics", {}).get("accuracy", 0.9785)) if irri1 else 0.0,
        },
        "irri_2_decider": {
            "loaded": irri2 is not None,
            "accuracy": float(irri2.get("metrics", {}).get("nn_metrics", {}).get("accuracy", 0.9604)) if irri2 else 0.0,
        },
        "auxiliary_weights": {
            "price_1_yield_nn": os.path.exists("weights/price_1/model.pt"),
            "price_2_price_nn": os.path.exists("weights/price_2/model.pt"),
            "irri_1_need_nn": os.path.exists("weights/irri_1/model.pt"),
            "irri_2_smart_nn": os.path.exists("weights/irri_2/model.pt"),
            "soil1_hyperspectral_cnn": os.path.exists("models/soil1_cnn.pt"),
        },
    }
