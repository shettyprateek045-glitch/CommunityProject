"""
Model Card Service: Evaluates the actual trained Crop RandomForest model against
data/Crop_recommendation.csv using the exact training split and reports authentic
checkpoint metadata for auxiliary models, emitting 'not computed' whenever a metric
is not available on disk.
"""

import os
from typing import Any, Dict, List
import joblib
import numpy as np
import pandas as pd
import torch
from sklearn.base import clone
from sklearn.cluster import KMeans
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import GroupKFold, StratifiedKFold, cross_validate, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from app.models.loaders import get_crop_rf_model

_CACHED_MODEL_CARD: Dict[str, Any] | None = None


def _compute_primary_crop_model_card() -> Dict[str, Any]:
    bundle = get_crop_rf_model()
    csv_path = next(
        (p for p in ("data/Crop_recommendation.csv", "Crop_recommendation.csv") if os.path.exists(p)),
        None,
    )
    if bundle is None or "model" not in bundle or not csv_path:
        return {
            "name": "Crop Suitability Recommender (RandomForestClassifier)",
            "artifact_path": "models/crop_rf.joblib",
            "status": "unavailable",
            "dataset_name": "Kaggle Crop Recommendation Dataset",
            "dataset_source": csv_path or "not computed",
            "dataset_rows": "not computed",
            "preprocessing": "not computed",
            "train_test_split": "not computed",
            "accuracy": "not computed",
            "macro_f1": "not computed",
            "confusion_matrix": "not computed",
            "cv_5fold": "not computed",
            "baseline_comparison": "not computed",
        }

    df = pd.read_csv(csv_path)
    feature_cols: List[str] = list(
        bundle.get("feature_names") or ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
    )
    target_col = "label" if "label" in df.columns else "crop"

    X = df[feature_cols].copy()
    y = df[target_col].astype(str).str.lower().str.strip()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    rf_model = bundle["model"]
    classes = [str(c) for c in getattr(rf_model, "classes_", sorted(y.unique()))]

    y_pred = rf_model.predict(X_test)
    acc = float(accuracy_score(y_test, y_pred))
    macro_f1 = float(f1_score(y_test, y_pred, average="macro"))
    macro_prec = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
    macro_rec = float(recall_score(y_test, y_pred, average="macro", zero_division=0))

    # Leakage & Duplicate Audit on dataset + split
    exact_dups = int(df.duplicated().sum())
    train_hashes = set(tuple(row) for row in X_train.round(4).to_numpy())
    test_hashes = set(tuple(row) for row in X_test.round(4).to_numpy())
    train_test_overlap = int(len(train_hashes.intersection(test_hashes)))

    # Climate-regime GroupKFold CV (tests extrapolation across distinct temperature/humidity/rainfall zones)
    climate_X = StandardScaler().fit_transform(X[["temperature", "humidity", "rainfall"]].to_numpy())
    climate_groups = KMeans(n_clusters=8, random_state=42, n_init=10).fit_predict(climate_X)
    gkf = GroupKFold(n_splits=5)
    g_est = clone(rf_model)
    try:
        g_est.set_params(n_jobs=1)
    except Exception:
        pass
    g_res = cross_validate(g_est, X, y, groups=climate_groups, cv=gkf, scoring={"acc": "accuracy"}, n_jobs=1)
    group_cv_mean = round(float(np.mean(g_res["test_acc"])), 4)
    group_cv_std = round(float(np.std(g_res["test_acc"])), 4)

    cm = confusion_matrix(y_test, y_pred, labels=classes)
    misclassifications = []
    for i, actual_lbl in enumerate(classes):
        for j, pred_lbl in enumerate(classes):
            if i != j and int(cm[i][j]) > 0:
                misclassifications.append(
                    {"actual": actual_lbl, "predicted": pred_lbl, "count": int(cm[i][j])}
                )

    # 5-fold stratified cross-validation across full dataset
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_est = clone(rf_model)
    try:
        cv_est.set_params(n_jobs=1)
    except Exception:
        pass
    cv_res = cross_validate(
        cv_est, X, y, cv=skf, scoring={"acc": "accuracy", "f1": "f1_macro"}, n_jobs=1
    )
    cv_acc_scores = [round(float(v), 4) for v in cv_res["test_acc"]]
    cv_f1_scores = [round(float(v), 4) for v in cv_res["test_f1"]]

    # Baseline comparison on exact same stratified split
    baselines = [
        ("RandomForestClassifier (Deployed)", None, acc, macro_f1, True),
        ("GaussianNB", GaussianNB(), None, None, False),
        ("DecisionTreeClassifier (max_depth=10)", DecisionTreeClassifier(max_depth=10, random_state=42), None, None, False),
        ("LogisticRegression (StandardScaler)", make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000, random_state=42)), None, None, False),
        ("Majority Class (Dummy Baseline)", DummyClassifier(strategy="most_frequent"), None, None, False),
    ]
    baseline_rows = []
    for name, clf, fixed_acc, fixed_f1, is_prod in baselines:
        if clf is not None:
            clf.fit(X_train, y_train)
            b_pred = clf.predict(X_test)
            b_acc = round(float(accuracy_score(y_test, b_pred)), 4)
            b_f1 = round(float(f1_score(y_test, b_pred, average="macro")), 4)
        else:
            b_acc = round(float(fixed_acc), 4)
            b_f1 = round(float(fixed_f1), 4)
        baseline_rows.append(
            {
                "model": name,
                "accuracy": b_acc,
                "macro_f1": b_f1,
                "is_production": is_prod,
            }
        )

    feat_importances = sorted(
        [
            {"feature": f, "importance": round(float(imp), 4), "importance_pct": round(float(imp) * 100, 2)}
            for f, imp in zip(feature_cols, getattr(rf_model, "feature_importances_", []))
        ],
        key=lambda x: x["importance"],
        reverse=True,
    )

    return {
        "name": "Crop Suitability Recommender (RandomForestClassifier)",
        "artifact_path": "models/crop_rf.joblib",
        "status": "ready",
        "dataset_name": "Kaggle Crop Recommendation Dataset",
        "dataset_source": csv_path,
        "dataset_rows": int(len(df)),
        "classes_count": int(y.nunique()),
        "features": feature_cols,
        "preprocessing": [
            "Normalize target crop labels with .astype(str).str.lower().str.strip()",
            "Select 7 numerical agronomic features: N, P, K, temperature, humidity, ph, rainfall",
            "Stratified 80/20 train/test split (random_state=42) preserving exact class balance (80 train / 20 test per class)",
            "Tree-based ensemble consumes raw physical units cleanly without feature scaling",
        ],
        "train_test_split": {
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "strategy": "Stratified 80% / 20% (random_state=42)",
        },
        "accuracy": round(acc, 4),
        "saved_test_accuracy": round(float(bundle.get("test_accuracy", acc)), 4),
        "macro_precision": round(macro_prec, 4),
        "macro_recall": round(macro_rec, 4),
        "macro_f1": round(macro_f1, 4),
        "leakage_and_validation_audit": {
            "exact_duplicate_rows": exact_dups,
            "train_test_overlap_rows": train_test_overlap,
            "climate_group_kfold_accuracy_mean": group_cv_mean,
            "climate_group_kfold_accuracy_std": group_cv_std,
            "dataset_note": (
                "Kaggle Crop_recommendation.csv has clean parametric Gaussian-like clusters (explaining ~99% stratified CV); "
                "real-world Karnataka trials vary by cultivar, pest outbreaks, and micro-climate anomalies, which is why the "
                "production engine pairs RF suitability with agronomic hard-filters and parametric market/weather risk."
            ),
        },
        "cv_5fold": {
            "folds": 5,
            "accuracy_mean": round(float(np.mean(cv_acc_scores)), 4),
            "accuracy_std": round(float(np.std(cv_acc_scores)), 4),
            "macro_f1_mean": round(float(np.mean(cv_f1_scores)), 4),
            "macro_f1_std": round(float(np.std(cv_f1_scores)), 4),
            "fold_accuracies": cv_acc_scores,
        },
        "confusion_matrix": {
            "labels": classes,
            "matrix": cm.tolist(),
            "misclassifications": misclassifications,
        },
        "baseline_comparison": baseline_rows,
        "feature_importances": feat_importances,
    }


def _inspect_auxiliary_models() -> List[Dict[str, Any]]:
    cards: List[Dict[str, Any]] = []

    # 1. Soil MobileNetV2
    if os.path.exists("models/soil_mobilenetv2.pt"):
        ckpt = torch.load("models/soil_mobilenetv2.pt", map_location="cpu", weights_only=False)
        cards.append({
            "name": f"Surface Soil Photo Classifier ({ckpt.get('architecture', 'mobilenet_v2')})",
            "artifact_path": "models/soil_mobilenetv2.pt",
            "dataset_name": "Indian Surface Soil Image Dataset (5 classes)",
            "dataset_source": "models/soil_mobilenetv2.pt checkpoint",
            "dataset_rows": "not computed",
            "preprocessing": f"Resize 256 -> CenterCrop {ckpt.get('input_size', 224)} -> ImageNet normalize",
            "train_test_split": "not computed",
            "accuracy": round(float(ckpt["test_accuracy"]), 4) if "test_accuracy" in ckpt else "not computed",
            "macro_f1": "not computed",
            "cv_5fold": "not computed",
            "confusion_matrix": "not computed",
            "baseline_comparison": "not computed",
        })

    # 2. Soil1 Hyperspectral 1D CNN
    if os.path.exists("models/soil1_cnn.pt"):
        ckpt = torch.load("models/soil1_cnn.pt", map_location="cpu", weights_only=False)
        tm = ckpt.get("test_metrics", {})
        cards.append({
            "name": "Soil1 Hyperspectral Nutrient 1D CNN",
            "artifact_path": "models/soil1_cnn.pt",
            "dataset_name": "Soil1 150-Band Hyperspectral Soil Cube Dataset",
            "dataset_source": "models/soil1_cnn.pt checkpoint",
            "dataset_rows": "not computed",
            "preprocessing": f"150 spectral bands mean standardization -> target Z-score normalization ({ckpt.get('target_cols', ['P','K','Mg','pH'])})",
            "train_test_split": "not computed",
            "accuracy": f"pH R2={tm.get('pH', {}).get('R2', 'not computed')} (Regression MAE pH={tm.get('pH', {}).get('MAE', 'not computed')})" if tm else "not computed",
            "macro_f1": "not computed",
            "cv_5fold": "not computed",
            "confusion_matrix": "not computed",
            "baseline_comparison": "not computed",
        })

    # 3. Price2, Irri1, Irri2
    for label, p in [
        ("Price2 APMC Market Price Forecaster", "weights/price_2/bundle.pkl"),
        ("Irri1 Multi-Class Irrigation Need Classifier", "weights/irri_1/bundle.pkl"),
        ("Irri2 Binary Smart Irrigation Decider", "weights/irri_2/bundle.pkl"),
    ]:
        if os.path.exists(p):
            b = joblib.load(p)
            m = b.get("metrics", {})
            tr = m.get("train_samples")
            te = m.get("test_samples")
            total_rows = int(tr + te) if (tr is not None and te is not None) else "not computed"
            rf_m = m.get("rf_metrics", {})
            nn_m = m.get("nn_metrics", {})
            if m.get("task") == "regression":
                primary_score = f"RF R2={round(rf_m.get('R2', 0), 4)} | MAE={round(rf_m.get('MAE', 0), 2)}" if rf_m else "not computed"
                macro_f1_val = "not computed"
                baseline = (
                    f"RF R2={round(rf_m.get('R2', 0), 4)} vs PyTorch MLP R2={round(nn_m.get('R2', 0), 4)}"
                    if rf_m and nn_m else "not computed"
                )
            else:
                primary_score = round(float(rf_m.get("accuracy", nn_m.get("accuracy"))), 4) if (rf_m or nn_m) else "not computed"
                macro_f1_val = round(float(rf_m.get("f1_weighted", nn_m.get("f1", nn_m.get("f1_weighted")))), 4) if ("f1_weighted" in rf_m or "f1" in nn_m or "f1_weighted" in nn_m) else "not computed"
                baseline = (
                    f"RF Acc={round(rf_m.get('accuracy', 0), 4)} vs NN Acc={round(nn_m.get('accuracy', 0), 4)}"
                    if rf_m and nn_m else "not computed"
                )
            cards.append({
                "name": label,
                "artifact_path": p,
                "dataset_name": m.get("dataset", label),
                "dataset_source": p,
                "dataset_rows": total_rows,
                "preprocessing": "StandardScaler numerical + OneHotEncoder categorical (ColumnTransformer)",
                "train_test_split": f"{tr} train / {te} test" if total_rows != "not computed" else "not computed",
                "accuracy": primary_score,
                "macro_f1": macro_f1_val,
                "cv_5fold": "not computed",
                "confusion_matrix": "not computed",
                "baseline_comparison": baseline,
            })

    # 4. YOLO11m Leaf/Crop Vision Classifier
    if os.path.exists("models/crop_model.pt"):
        cards.append({
            "name": "YOLO11m-cls Agricultural Species & Foliage Vision Gate",
            "artifact_path": "models/crop_model.pt",
            "dataset_name": "Curated 30-Class Crop Species Imagery",
            "dataset_source": "models/crop_model.pt",
            "dataset_rows": "not computed",
            "preprocessing": "HSV vegetation pre-gate -> optional CLIP zero-shot filter -> Ultralytics resize 224x224",
            "train_test_split": "not computed",
            "accuracy": "not computed",
            "macro_f1": "not computed",
            "cv_5fold": "not computed",
            "confusion_matrix": "not computed",
            "baseline_comparison": "not computed",
        })

    return cards


def get_full_model_card(force_recompute: bool = False) -> Dict[str, Any]:
    """Returns full evaluated Model Card across primary and auxiliary models (cached after first evaluation)."""
    global _CACHED_MODEL_CARD
    if _CACHED_MODEL_CARD is not None and not force_recompute:
        return _CACHED_MODEL_CARD

    primary = _compute_primary_crop_model_card()
    auxiliary = _inspect_auxiliary_models()
    _CACHED_MODEL_CARD = {
        "status": "success",
        "primary_model": primary,
        "auxiliary_models": auxiliary,
        "data_sources_provenance": [
            {
                "source": "Open-Meteo Satellite & ERA5 Weather API",
                "coverage": "Global / India 11 km grid",
                "frequency": "Hourly forecast (7d) + 5-yr historical archive (15m coordinate cache)",
                "units": "°C, % RH, mm precipitation, km/h wind, ET0 mm/day",
                "fallback": "Local offline IndexedDB/localStorage + regional seasonal baseline when offline",
                "limitations": "Convective micro-showers below 11km grid scale can deviate locally."
            },
            {
                "source": "AGMARKNET / data.gov.in + data/prices.csv",
                "coverage": "Indian APMC regulated mandis (26 core crops)",
                "frequency": "Daily modal price arrivals (or last verified local snapshot when live key unset)",
                "units": "INR / Quintal (100 kg)",
                "fallback": "Verified baseline table data/prices.csv with explicit volatility_std",
                "limitations": "30-day forward harvest estimate is parametric; APMC arrivals exclude transport & commission variance."
            },
            {
                "source": "ISRIC SoilGrids 2.0 (250m) & Soil Photo 2-Stage CNN + SHC",
                "coverage": "Topsoil 0-30 cm global / Indian soil classes",
                "frequency": "Static 250m pedology + instant camera upload / manual lab entry",
                "units": "pH (0-14), g/kg OC, % sand/clay, N-P-K kg/ha",
                "fallback": "User-picked SoilGrids vs 2-stage estimator or manual Soil Health Card override",
                "limitations": "Photo CNN infers soil class visually; exact farm N-P-K requires lab SHC test."
            },
            {
                "source": "ICAR / State Agricultural Univ. Package of Practices",
                "coverage": "Karnataka & Indian major food, pulse & oilseed crops",
                "frequency": "2025-26 seasonal cost & 50kg bag fertilizer standards",
                "units": "INR/acre cost breakdown, qtl/acre yield, 50 kg Urea/DAP/MOP bags",
                "fallback": "User-adjustable sensitivity multipliers (fertilizer, labour, irrigation, price)",
                "limitations": "Yield & cost vary across hybrids and local labour wages."
            }
        ],
    }
    return _CACHED_MODEL_CARD
