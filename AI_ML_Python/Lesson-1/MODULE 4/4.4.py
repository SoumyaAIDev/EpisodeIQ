#In InsureClaim Vision, an adjuster asks why a claim was flagged with an 82% fraud risk. Using Permutation Feature Importance or additive contributions, write an explanation generator that returns the top 2 features driving the risk score.

base_risk = 0.20

fraud_contributions = {
    "Claim Amount": 0.35,
    "Invoice Mismatch": 0.27,
    "Previous Claims": 0.12,
    "Verified Documents": -0.12
}

fraud_risk = base_risk + sum(fraud_contributions.values())

top_features = sorted(
    fraud_contributions.items(),
    key=lambda item: item[1],
    reverse=True
)[:2]

print("INSURECLAIM VISION - FRAUD EXPLANATION")
print("-" * 45)

print(f"Predicted Fraud Risk: {fraud_risk * 100:.1f}%")

print("\nTop 2 Features Driving Fraud Risk:")

for feature, contribution in top_features:
    print(f"{feature}: +{contribution * 100:.1f}%")

print("\nAdjuster Explanation:")

explanation = (
    f"This claim was flagged with a {fraud_risk * 100:.1f}% "
    f"fraud risk. The main contributing factors are "
    f"{top_features[0][0]} and {top_features[1][0]}, "
    f"which increase the predicted risk by "
    f"{top_features[0][1] * 100:.1f}% and "
    f"{top_features[1][1] * 100:.1f}%, respectively."
)

print(explanation)

print("\nFraud explanation generated successfully!")