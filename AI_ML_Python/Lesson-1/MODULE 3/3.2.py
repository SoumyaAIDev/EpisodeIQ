#In SensorGuard, train a Ridge regression model to predict Remaining Useful Life (RUL) from vibration and temperature readings. Compare coefficients across `alpha=0.01` and `alpha=100.0` to observe weight shrinkage.
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_squared_error, r2_score

data = {
    "vibration": [2.1, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5],
    "temperature": [40, 42, 45, 48, 50, 53, 56, 58, 61, 65],
    "RUL": [95, 90, 85, 78, 72, 65, 58, 52, 45, 38]
}

df = pd.DataFrame(data)

X = df[["vibration", "temperature"]]
y = df["RUL"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

alphas = [0.01, 100.0]
results = []

for alpha in alphas:
    model = Pipeline([
        ("scaler", StandardScaler()),
        ("ridge", Ridge(alpha=alpha))
    ])

    model.fit(X_train, y_train)

    predictions = model.predict(X_test)

    coefficients = model.named_steps["ridge"].coef_

    mse = mean_squared_error(y_test, predictions)
    r2 = r2_score(y_test, predictions)

    results.append({
        "Alpha": alpha,
        "Vibration Coefficient": coefficients[0],
        "Temperature Coefficient": coefficients[1],
        "MSE": mse,
        "R2 Score": r2
    })

results_df = pd.DataFrame(results)

print("Ridge Regression Coefficient Comparison")
print(results_df.to_string(index=False))

print("\nWeight Shrinkage Comparison")

for feature in ["Vibration Coefficient", "Temperature Coefficient"]:
    low_alpha = abs(results_df.loc[0, feature])
    high_alpha = abs(results_df.loc[1, feature])

    print(f"{feature}:")
    print(f"  Alpha 0.01  = {low_alpha:.4f}")
    print(f"  Alpha 100.0 = {high_alpha:.4f}")