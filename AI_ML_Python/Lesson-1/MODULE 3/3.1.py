#In InsureClaim Vision, claim records belong to different insurance policyholders with multiple claims each. Use `GroupKFold` from scikit-learn to split a dataset so that all claims from any given policyholder appear exclusively in either train or validation, preventing identity leakage.

import pandas as pd
from sklearn.model_selection import GroupKFold

# Sample insurance claim dataset
data = {
    "policyholder_id": [101, 101, 102, 102, 103, 103, 104, 104, 105, 105],
    "claim_amount": [5000, 7000, 3000, 4500, 8000, 9000, 2000, 3500, 6000, 7500],
    "claim_type": ["Health", "Health", "Auto", "Auto", "Health",
                   "Auto", "Life", "Life", "Auto", "Health"],
    "fraud": [0, 0, 1, 0, 0, 1, 0, 0, 1, 0]
}

df = pd.DataFrame(data)

# Features and target
X = df[["claim_amount", "claim_type"]]
y = df["fraud"]

# Policyholder IDs as groups
groups = df["policyholder_id"]

# Convert categorical feature into numerical format
X = pd.get_dummies(X, columns=["claim_type"])

# Initialize GroupKFold
gkf = GroupKFold(n_splits=5)

# Split dataset
for fold, (train_idx, val_idx) in enumerate(
    gkf.split(X, y, groups=groups), start=1
):

    X_train = X.iloc[train_idx]
    X_val = X.iloc[val_idx]

    y_train = y.iloc[train_idx]
    y_val = y.iloc[val_idx]

    print(f"\nFold {fold}")
    print("Training policyholders:",
          groups.iloc[train_idx].unique())

    print("Validation policyholders:",
          groups.iloc[val_idx].unique())

    print("Training records:", len(X_train))
    print("Validation records:", len(X_val))

    # Check for identity leakage
    assert set(groups.iloc[train_idx]).isdisjoint(
        set(groups.iloc[val_idx])
    )

print("\nNo policyholder identity leakage detected!")
