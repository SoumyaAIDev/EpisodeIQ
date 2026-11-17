
def calculate_total_sales(transactions):
    total = 0.0
    valid_count = 0

    for item in transactions:
        try:
            # Convert string into float
            amount = float(item)

            # Add amount to total
            total += amount

            # Increment valid transaction count
            valid_count += 1

        except ValueError:
            print(f"Skipping malformed entry: {item}")

    return total, valid_count


# Input records
records = ["150.50", "20.00", "invalid", "89.90"]

# Function call
revenue, count = calculate_total_sales(records)

# Display output
print(f"Processed {count} records totaling ${revenue:.2f}")
