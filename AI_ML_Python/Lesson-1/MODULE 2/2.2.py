#In SensorGuard, calculate the Z-scores for a temperature array: `(x - mean) / std`. Filter and return all readings with absolute Z-score > 3.0 (3-sigma rule for anomaly candidate screening).
import numpy as np

# Temperature readings from sensors
temperatures = np.array([25, 26, 24, 27, 25, 26, 80, 24, 23, 90])

# Calculate mean and standard deviation
mean = np.mean(temperatures)
std = np.std(temperatures)

# Calculate Z-scores
z_scores = (temperatures - mean) / std

# Filter anomaly candidates (absolute Z-score > 3)
anomalies = temperatures[np.abs(z_scores) > 3.0]

print("Mean:", mean)
print("Standard Deviation:", std)
print("Z-scores:", z_scores)
print("Anomaly candidates:", anomalies)
