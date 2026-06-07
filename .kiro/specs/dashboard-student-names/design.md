# Design Document

## Overview

This design addresses the issue where the Recent Payment Activity section on the Dashboard displays identical entries without student names. The fix involves updating the Dashboard component to correctly access the student name from the nested `payment_details` object returned by the Payment Transaction API.

## Architecture

The solution requires a minimal frontend-only change. No backend modifications are needed since the API already returns student information in the `payment_details` field.

### Current Data Flow

```
API Response → Dashboard Component → Incorrect field access (created_by_name)
```

### Updated Data Flow

```
API Response → Dashboard Component → Correct field access (payment_details.student_name)
```

## Components and Interfaces

### Affected Component

**File:** `frontend/src/pages/Dashboard.jsx`

### API Response Structure

The Payment Transaction API returns data in this format:

```json
{
  "id": 1,
  "payment": 1,
  "payment_details": {
    "student_name": "John Doe",
    "student_id": "2024-0001",
    "payment_event_name": "Membership Fee",
    "total_amount_due": "1500.00",
    "remaining_balance": "0.00"
  },
  "amount_paid": "1500.00",
  "payment_date": "2025-11-30",
  "payment_method": "cash",
  "reference_number": null,
  "remarks": null,
  "created_by": 1,
  "created_by_username": "admin"
}
```

### Required Changes

1. Update the transaction display to access `transaction.payment_details?.student_name` instead of `transaction.created_by_name`
2. Update the avatar initial to use the student name's first character
3. Add defensive checks for the nested `payment_details` object

## Data Models

No changes to data models required. The existing `PaymentTransactionSerializer` already provides the necessary `payment_details` field with `student_name`.

## Error Handling

- Use optional chaining (`?.`) to safely access nested `payment_details` properties
- Provide fallback values when student name is unavailable:
  - Display text: "Payment Transaction"
  - Avatar initial: "U"

## Testing Strategy

Manual verification:
1. View the Dashboard page
2. Confirm each transaction in Recent Payment Activity shows the student's name
3. Confirm the avatar shows the first letter of the student's name
4. Verify different transactions are now distinguishable
