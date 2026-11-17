
from statsmodels.stats.proportion import proportions_ztest

# Number of customers
n_control = 1000
n_treatment = 1000

# Retention rates
retention_control = 0.82
retention_treatment = 0.86

# Convert retention rates into retained customer counts
successes = [
    int(n_control * retention_control),
    int(n_treatment * retention_treatment)
]

# Sample sizes
nobs = [n_control, n_treatment]

# Perform two-proportion Z-test
z_stat, p_value = proportions_ztest(
    successes,
    nobs,
    alternative='two-sided'
)

# Display results
print("Control retained:", successes[0])
print("Treatment retained:", successes[1])
print("Z-statistic:", z_stat)
print("P-value:", p_value)

# Check statistical significance
if p_value < 0.05:
    print("Result: Statistically significant difference.")
else:
    print("Result: Not statistically significant.")
