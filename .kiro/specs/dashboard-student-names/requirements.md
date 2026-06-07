# Requirements Document

## Introduction

This document specifies the requirements for displaying student names in the Recent Payment Activity section of the Dashboard. Currently, all payment transaction entries appear identical because they show "Payment Transaction" as the title instead of the student's name, making it impossible to distinguish between different transactions.

## Glossary

- **Dashboard**: The main overview page displaying summary statistics and recent payment activity
- **Recent Payment Activity**: A section on the Dashboard showing the 5 most recent payment transactions
- **Payment Transaction**: A record of a payment made by a student for a payment event
- **Student Name**: The full name of the student associated with a payment transaction

## Requirements

### Requirement 1: Display Student Name in Recent Payment Activity

**User Story:** As an administrator, I want to see the student's name for each transaction in the Recent Payment Activity section, so that I can quickly identify which student made each payment.

#### Acceptance Criteria

1. WHEN a payment transaction is displayed in the Recent Payment Activity section, THE Dashboard SHALL display the student's full name as the primary identifier for each transaction entry.

2. WHEN the student name is available from the payment transaction data, THE Dashboard SHALL use the student name from the `payment_details.student_name` field returned by the API.

3. WHEN the student name is not available, THE Dashboard SHALL display "Payment Transaction" as a fallback text.

4. THE Dashboard SHALL display the first letter of the student's name in the avatar circle for each transaction entry.

5. WHEN displaying the avatar initial, THE Dashboard SHALL use the first character of the student name, or "U" if the student name is unavailable.
