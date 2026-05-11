import json
import os
from collections import Counter

import joblib
import numpy as np
from flask import Flask, jsonify, request
from flask_cors import CORS


app = Flask(__name__)
CORS(app)

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
LABEL_MAP = {0: "Safe", 1: "Moderate", 2: "Unsafe"}


def load_model(filename):
    return joblib.load(os.path.join(MODEL_DIR, filename))


dt_model = load_model("decision_tree.joblib")
knn_model = load_model("knn.joblib")
lr_model = load_model("logistic_regression.joblib")
scaler = load_model("scaler.joblib")


def load_metadata():
    metadata_path = os.path.join(MODEL_DIR, "metadata.json")
    if not os.path.exists(metadata_path):
        return {
            "decision_tree": {"accuracy": None},
            "knn": {"accuracy": None},
            "logistic_regression": {"accuracy": None},
        }

    with open(metadata_path, "r", encoding="utf-8") as file:
        return json.load(file)


def validate_payload(data):
    required_fields = ["pH", "turbidity", "tds", "temperature"]
    for field in required_fields:
        if field not in data:
            return f"{field} is required"
        try:
            float(data[field])
        except (TypeError, ValueError):
            return f"{field} must be a valid number"
    return None


def predict_with_confidence(model, X):
    pred = int(model.predict(X)[0])
    proba = model.predict_proba(X)[0]
    confidence = round(float(proba[pred]) * 100, 1)
    return {"label": LABEL_MAP[pred], "confidence": confidence, "label_index": pred}


def compute_wqi(pH, turbidity, tds, temperature):
    standards = {
        "pH": {"Si": 8.5, "Vi": 7.0},
        "turbidity": {"Si": 1.0, "Vi": 0.0},
        "tds": {"Si": 600.0, "Vi": 0.0},
        "temperature": {"Si": 25.0, "Vi": 20.0},
    }
    params = {
        "pH": pH,
        "turbidity": turbidity,
        "tds": tds,
        "temperature": temperature,
    }
    sum_inv_si = sum(1 / values["Si"] for values in standards.values())
    K = 1 / sum_inv_si
    wqi = 0

    for key, value in params.items():
        Si = standards[key]["Si"]
        Vi = standards[key]["Vi"]
        Wi = K / Si
        Qi = ((value - Vi) / (Si - Vi)) * 100
        wqi += Wi * Qi

    return round(float(wqi), 2)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "models_loaded": True})


@app.route("/model-info", methods=["GET"])
def model_info():
    return jsonify(load_metadata())


@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True) or {}
    validation_error = validate_payload(data)
    if validation_error:
        return jsonify({"success": False, "error": validation_error}), 400

    pH = float(data["pH"])
    turbidity = float(data["turbidity"])
    tds = float(data["tds"])
    temperature = float(data["temperature"])

    X_raw = np.array([[pH, turbidity, tds, temperature]])
    X_scaled = scaler.transform(X_raw)

    dt_result = predict_with_confidence(dt_model, X_raw)
    knn_result = predict_with_confidence(knn_model, X_scaled)
    lr_result = predict_with_confidence(lr_model, X_scaled)

    votes = [dt_result["label"], knn_result["label"], lr_result["label"]]
    consensus = Counter(votes).most_common(1)[0][0]

    return jsonify(
        {
            "predictions": {
                "decision_tree": dt_result,
                "knn": knn_result,
                "logistic_regression": lr_result,
            },
            "consensus": consensus,
            "wqi": compute_wqi(pH, turbidity, tds, temperature),
            "input": {
                "pH": pH,
                "turbidity": turbidity,
                "tds": tds,
                "temperature": temperature,
            },
        }
    )


if __name__ == "__main__":
    app.run(port=5001, debug=False)
