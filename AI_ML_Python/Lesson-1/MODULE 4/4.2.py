#In SensorGuard, RUL predictions of industrial pumps yield actual values `[120, 85, 40, 15]` cycles and predictions `[110, 90, 45, 5]`. Write a function to compute MAE and RMSE. Explain why RMSE is greater than MAE.

import numpy as np

def calculate_errors(actual, predicted):
    mae = np.mean(np.abs(actual - predicted))

    rmse = np.sqrt(np.mean((actual - predicted) ** 2))

    return mae, rmse


actual = np.array([120, 85, 40, 15])
predicted = np.array([110, 90, 45, 5])

mae, rmse = calculate_errors(actual, predicted)

print("Actual RUL:", actual)
print("Predicted RUL:", predicted)

print("\nRegression Metrics:")
print("MAE:", round(mae, 2))
print("RMSE:", round(rmse, 2))

print("\nMAE and RMSE calculation completed successfully!")