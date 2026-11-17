# Given probabilities
p_churn = 0.10
p_no_churn = 1 - p_churn

p_tickets_given_churn = 0.70
p_tickets_given_no_churn = 0.15

# Calculate total probability of high tickets
p_tickets = (
    p_tickets_given_churn * p_churn
    + p_tickets_given_no_churn * p_no_churn
)

# Apply Bayes' theorem
posterior = (
    p_tickets_given_churn * p_churn
) / p_tickets

print("Posterior Probability:", posterior)
print("Churn Probability:", posterior * 100, "%")