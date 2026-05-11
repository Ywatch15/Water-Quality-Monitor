import json
import os

import joblib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier


BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, "models")


def generate_dataset():
    np.random.seed(42)
    n_safe = 200
    n_moderate = 200
    n_unsafe = 200

    safe_pH = np.random.uniform(6.5, 8.5, n_safe)
    safe_turb = np.random.uniform(0.1, 1.0, n_safe)
    safe_tds = np.random.uniform(50, 500, n_safe)
    safe_temp = np.random.uniform(10, 25, n_safe)

    mod_pH = np.random.uniform(6.0, 9.0, n_moderate)
    mod_turb = np.random.uniform(1.0, 5.0, n_moderate)
    mod_tds = np.random.uniform(400, 900, n_moderate)
    mod_temp = np.random.uniform(20, 35, n_moderate)

    uns_pH = np.concatenate(
        [
            np.random.uniform(3.0, 5.5, n_unsafe // 2),
            np.random.uniform(9.5, 12.0, n_unsafe // 2),
        ]
    )
    uns_turb = np.random.uniform(5.0, 50.0, n_unsafe)
    uns_tds = np.random.uniform(800, 2000, n_unsafe)
    uns_temp = np.random.uniform(35, 50, n_unsafe)

    pH = np.concatenate([safe_pH, mod_pH, uns_pH])
    turbidity = np.concatenate([safe_turb, mod_turb, uns_turb])
    tds = np.concatenate([safe_tds, mod_tds, uns_tds])
    temperature = np.concatenate([safe_temp, mod_temp, uns_temp])
    labels = np.array([0] * n_safe + [1] * n_moderate + [2] * n_unsafe)

    X = np.column_stack([pH, turbidity, tds, temperature])
    return X, labels


def main():
    X, y = generate_dataset()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.30, random_state=42, stratify=y
    )

    scaler = StandardScaler()
    X_train_sc = scaler.fit_transform(X_train)
    X_test_sc = scaler.transform(X_test)

    dt_model = DecisionTreeClassifier(
        criterion="gini",
        max_depth=5,
        min_samples_split=5,
        random_state=42,
    )
    dt_model.fit(X_train, y_train)
    dt_acc = accuracy_score(y_test, dt_model.predict(X_test)) * 100

    knn_model = KNeighborsClassifier(n_neighbors=5, metric="euclidean")
    knn_model.fit(X_train_sc, y_train)
    knn_acc = accuracy_score(y_test, knn_model.predict(X_test_sc)) * 100

    lr_model = LogisticRegression(max_iter=1000, solver="lbfgs", random_state=42)
    lr_model.fit(X_train_sc, y_train)
    lr_acc = accuracy_score(y_test, lr_model.predict(X_test_sc)) * 100

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(dt_model, os.path.join(MODEL_DIR, "decision_tree.joblib"))
    joblib.dump(knn_model, os.path.join(MODEL_DIR, "knn.joblib"))
    joblib.dump(lr_model, os.path.join(MODEL_DIR, "logistic_regression.joblib"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "scaler.joblib"))

    metadata = {
        "decision_tree": {"accuracy": round(float(dt_acc), 2)},
        "knn": {"accuracy": round(float(knn_acc), 2)},
        "logistic_regression": {"accuracy": round(float(lr_acc), 2)},
    }
    with open(os.path.join(MODEL_DIR, "metadata.json"), "w", encoding="utf-8") as file:
        json.dump(metadata, file, indent=2)

    print("All models saved to ml/models/")
    print(f"Decision Tree accuracy : {dt_acc:.2f}%")
    print(f"KNN accuracy           : {knn_acc:.2f}%")
    print(f"Logistic Reg accuracy  : {lr_acc:.2f}%")


if __name__ == "__main__":
    main()
