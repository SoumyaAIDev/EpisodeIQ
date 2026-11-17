#In SensorGuard, sensor telemetry has missing temperature readings and categorical machine models ('M-Alpha', 'M-Beta'). Construct a `ColumnTransformer` that imputes missing temperature with the mean, scales it with `RobustScaler`, and one-hot encodes the machine models.

import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import RobustScaler, OneHotEncoder
from sklearn.pipeline import Pipeline

data = pd.DataFrame({
    "temperature": [45.5, 50.2, None, 48.0, 55.5, None],
    "machine_model": [
        "M-Alpha", "M-Beta", "M-Alpha",
        "M-Beta", "M-Alpha", "M-Beta"
    ]
})

print("Original Sensor Data:")
print(data)

temperature_pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="mean")),
    ("scaler", RobustScaler())
])

preprocessor = ColumnTransformer([
    ("temperature", temperature_pipeline, ["temperature"]),
    ("machine_model", OneHotEncoder(handle_unknown="ignore"), ["machine_model"])
])

transformed_data = preprocessor.fit_transform(data)

feature_names = preprocessor.get_feature_names_out()

result = pd.DataFrame(
    transformed_data,
    columns=feature_names
)

print("\nTransformed Sensor Data:")
print(result.round(3))

print("\nMissing temperature values handled successfully!")
print("Feature transformation completed successfully!")