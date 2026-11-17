#Given a batch of 5 customer feature vectors (shape 5, 3) and a neural layer weight matrix of shape (3, 4), perform matrix multiplication using NumPy's `@` operator and add a bias vector of shape (4,). Confirm the output shape is (5, 4).
import numpy as np

# Customer feature vectors (5 customers, 3 features)
X = np.array([
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
    [2, 3, 4],
    [5, 6, 7]
])

# Weight matrix (3 input features, 4 neurons)
W = np.array([
    [1, 2, 3, 4],
    [5, 6, 7, 8],
    [9, 10, 11, 12]
])

# Bias vector (4 neurons)
b = np.array([1, 2, 3, 4])

# Matrix multiplication and bias addition
output = X @ W + b

print("Output:")
print(output)

print("Output shape:", output.shape)