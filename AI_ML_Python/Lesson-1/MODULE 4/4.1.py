#In ChurnShield, the retention marketing team has budget to contact only 100 customers. What metric should you optimize if marketing requires that at least 80% of contacted customers are truly at risk of churn? Calculate precision at that threshold.

import numpy as np

from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score

X, y = make_classification(
    n_samples=2000,
    n_features=10,
    n_informative=6,
    n_redundant=2,
    weights=[0.8, 0.2],
    random_state=42
)

X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

model = LogisticRegression(max_iter=1000)
model.fit(X_train, y_train)

churn_probabilities = model.predict_proba(X_test)[:, 1]

top_100_indices = np.argsort(churn_probabilities)[-100:][::-1]

y_true_top_100 = y_test[top_100_indices]

precision_at_100 = precision_score(
    y_true_top_100,
    np.ones(100, dtype=int)
)

probability_threshold = churn_probabilities[top_100_indices[-1]]

print("ChurnShield Marketing Campaign")
print("Customers contacted:", len(top_100_indices))
print("Actual churn-risk customers:", np.sum(y_true_top_100))
print("Precision@100:", round(precision_at_100, 4))
print("Precision percentage:", round(precision_at_100 * 100, 2), "%")
print("100th customer probability threshold:", round(probability_threshold, 4))

if precision_at_100 >= 0.80:
    print("Requirement satisfied: Precision is at least 80%.")
else:
    print("Requirement not satisfied: Precision is below 80%.")

print("\nPrecision@100 evaluation completed successfully!")