#In ChurnShield, suppose losing a customer costs $600 and sending a retention discount costs $30. Compute the cost-optimal classification threshold. If a customer's churn probability is 0.08, should the discount offer be triggered?
customer_loss_cost = 600
discount_cost = 30

churn_probability = 0.08

threshold = discount_cost / (customer_loss_cost + discount_cost)

print("ChurnShield Cost Optimization")
print("Customer Loss Cost: $", customer_loss_cost)
print("Retention Discount Cost: $", discount_cost)

print("\nCost-Optimal Threshold:", round(threshold, 4))
print("Threshold Percentage:", round(threshold * 100, 2), "%")

expected_loss_without_discount = churn_probability * customer_loss_cost

print("\nCustomer Churn Probability:", churn_probability)
print("Expected Loss Without Discount: $", round(expected_loss_without_discount, 2))
print("Discount Cost: $", discount_cost)

if churn_probability >= threshold:
    print("\nDecision: Trigger the retention discount.")
else:
    print("\nDecision: Do not trigger the retention discount.")

print("\nCost optimization completed successfully!")