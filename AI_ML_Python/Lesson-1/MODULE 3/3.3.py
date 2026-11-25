#In ChurnShield, train both a `RandomForestClassifier` and an `HistGradientBoostingClassifier` on a synthetic dataset. Compare their training times and test ROC-AUC scores.
import numpy as np
import pandas as pd
import time

from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

X, y = make_classification(
    n_samples=5000,
    n_features=10,
    n_informative=6,
    n_redundant=2,
    n_classes=2,
    weights=[0.8, 0.2],
    random_state=42
)

X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

models = {
    "Random Forest": RandomForestClassifier(
        n_estimators=100,
        max_depth=8,
        random_state=42,
        n_jobs=-1
    ),
    "Hist Gradient Boosting": HistGradientBoostingClassifier(
        max_iter=100,
        max_depth=8,
        random_state=42
    )
}

results = []

for name, model in models.items():
    start_time = time.time()

    model.fit(X_train, y_train)

    training_time = time.time() - start_time

    probabilities = model.predict_proba(X_test)[:, 1]

    roc_auc = roc_auc_score(y_test, probabilities)

    results.append({
        "Model": name,
        "Training Time (seconds)": round(training_time, 4),
        "Test ROC-AUC": round(roc_auc, 4)
    })

results_df = pd.DataFrame(results)

print("ChurnShield Model Comparison")
print(results_df.to_string(index=False))

print("\nBest ROC-AUC Model:")
best_model = results_df.loc[results_df["Test ROC-AUC"].idxmax()]
print(best_model["Model"])

print("\nModel comparison completed successfully!")