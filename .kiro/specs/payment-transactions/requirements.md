# Requirements Document

## Introduction

The Payment Transactions feature extends the Budget Tracker application's payment system to support partial payments and comprehensive transaction tracking. This enhancement links every payment record to a specific Payment Event, tracks multiple payment installments through a transaction ledger, and provides real-time balance calculations. The feature enables students to pay fees in multiple smaller amounts while maintaining accurate financial records and payment status tracking.

## Glossary

- **System**: The Budget Tracker Application
- **Admin**: An authenticated user with administrative privileges who manages students, payments, and transactions
- **Payment Event**: A defined fee structure that specifies an amount, description, and target recipients
- **Payment Record**: A parent record that tracks the total obligation, amount paid, and remaining balance for a student's payment event
- **Payment Transaction**: An individual payment installment record that captures a specific amount paid at a specific time
- **Transaction Ledger**: The complete history of all payment transactions for a payment record
- **Total Amount Due**: The full amount a student owes for a payment event
- **Amount Paid**: The cumulative sum of all completed payment transactions
- **Remaining Balance**: The difference between total amount due and amount paid
- **Payment Status**: The current state of a payment record (Pending, Partially Paid, or Paid)
- **Payment Method**: The mechanism used to make a payment (Cash, Bank Transfer, Credit Card, etc.)
- **Year Level**: The academic year classification of a student (1st Year, 2nd Year, 3rd Year, 4th Year)

## Requirements

### Requirement 1

**User Story:** As an admin, I want every payment record to be linked to a specific payment event, so that I can track which fee structure each payment belongs to.

#### Acceptance Criteria

1. THE System SHALL require a payment event reference when creating a payment record.
2. THE System SHALL store the payment event reference as a foreign key relationship in the payment record.
3. THE System SHALL automatically populate the total amount due from the linked payment event.
4. THE System SHALL display the payment event name when viewing payment records.
5. WHEN a payment event is deleted, THE System SHALL prevent deletion if linked payment records exist with transactions.

### Requirement 2

**User Story:** As an admin, I want payment records to track total amount due, amount paid, and remaining balance, so that I can see the payment progress at a glance.

#### Acceptance Criteria

1. THE System SHALL store the total amount due in each payment record based on the linked payment event.
2. THE System SHALL calculate and store the amount paid as the sum of all completed payment transactions.
3. THE System SHALL calculate the remaining balance as total amount due minus amount paid.
4. THE System SHALL update the amount paid automatically whenever a payment transaction is created.
5. THE System SHALL display total amount due, amount paid, and remaining balance for each payment record.

### Requirement 3

**User Story:** As an admin, I want payment records to have status values of Pending, Partially Paid, or Paid, so that I can quickly identify payment progress.

#### Acceptance Criteria

1. THE System SHALL set payment status to Pending when amount paid equals zero.
2. THE System SHALL set payment status to Partially Paid when amount paid is greater than zero and less than total amount due.
3. THE System SHALL set payment status to Paid when amount paid equals or exceeds total amount due.
4. THE System SHALL update payment status automatically whenever a payment transaction is created.
5. THE System SHALL display payment status with visual indicators (badges or color coding).

### Requirement 4

**User Story:** As an admin, I want to create payment transactions for partial payments, so that I can record multiple installment payments from students.

#### Acceptance Criteria

1. THE System SHALL allow creating payment transactions with fields: payment record reference, amount paid, date, payment method, and remarks.
2. THE System SHALL validate that the transaction amount is a positive decimal value not exceeding 9999999.99.
3. THE System SHALL validate that the transaction amount does not cause the total amount paid to exceed the total amount due by more than a reasonable tolerance.
4. THE System SHALL store the transaction date and payment method for each transaction.
5. THE System SHALL allow optional remarks for each transaction to capture additional context.

### Requirement 5

**User Story:** As an admin, I want the system to automatically update payment records when transactions are created, so that balances and status remain accurate without manual intervention.

#### Acceptance Criteria

1. WHEN a payment transaction is created, THE System SHALL add the transaction amount to the payment record's amount paid.
2. WHEN a payment transaction is created, THE System SHALL recalculate the remaining balance.
3. WHEN a payment transaction is created, THE System SHALL update the payment status based on the new amount paid.
4. THE System SHALL perform all updates within a single database transaction to ensure data consistency.
5. WHEN a payment transaction is deleted, THE System SHALL recalculate the payment record's amount paid, remaining balance, and status.

### Requirement 6

**User Story:** As an admin, I want to view a transaction history for each payment record, so that I can see all partial payments made by a student.

#### Acceptance Criteria

1. THE System SHALL display a list of all payment transactions for a specific payment record.
2. THE System SHALL show transaction details including amount paid, date, payment method, and remarks.
3. THE System SHALL sort transactions by date in descending order (most recent first).
4. THE System SHALL display the cumulative amount paid after each transaction.
5. THE System SHALL allow filtering transactions by date range or payment method.

### Requirement 7

**User Story:** As an admin, I want a "Make Payment" button on each payment record, so that I can quickly add a new payment transaction.

#### Acceptance Criteria

1. THE System SHALL display a "Make Payment" button for each payment record with status Pending or Partially Paid.
2. WHEN the Admin clicks the "Make Payment" button, THE System SHALL open a form or modal for entering transaction details.
3. THE System SHALL pre-populate the remaining balance as a suggested payment amount in the form.
4. THE System SHALL allow the Admin to enter a different amount if paying less than the remaining balance.
5. THE System SHALL validate that the entered amount does not exceed the remaining balance by more than a reasonable tolerance.

### Requirement 8

**User Story:** As an admin, I want the payment transaction form to capture amount, payment method, date, and remarks, so that I can record complete payment information.

#### Acceptance Criteria

1. THE System SHALL provide input fields for amount to pay, payment method, date, and remarks.
2. THE System SHALL validate that the amount to pay is a positive number.
3. THE System SHALL provide a dropdown or selection for payment method with options: Cash, Bank Transfer, Credit Card, Debit Card, Online Payment, Check.
4. THE System SHALL default the transaction date to the current date but allow modification.
5. THE System SHALL allow optional remarks with a maximum length of 500 characters.

### Requirement 9

**User Story:** As an admin, I want to see a transaction history section for each payment record, so that I can review all partial payments without navigating away.

#### Acceptance Criteria

1. THE System SHALL display a transaction history section within the payment record detail view.
2. THE System SHALL show each transaction with amount paid, date, payment method, and remarks.
3. THE System SHALL display the transaction count (e.g., "3 transactions").
4. THE System SHALL show the total amount paid across all transactions.
5. THE System SHALL provide an option to expand or collapse the transaction history.

### Requirement 10

**User Story:** As an admin, I want to see total paid, remaining balance, and status badge for each payment record, so that I can quickly assess payment progress.

#### Acceptance Criteria

1. THE System SHALL display the total amount paid prominently in the payment record view.
2. THE System SHALL display the remaining balance with visual emphasis if balance is greater than zero.
3. THE System SHALL display a status badge with distinct colors: gray for Pending, yellow for Partially Paid, green for Paid.
4. THE System SHALL show a progress bar indicating the percentage of payment completed.
5. THE System SHALL calculate the progress percentage as (amount paid / total amount due) × 100.

### Requirement 11

**User Story:** As an admin, I want to filter payments by payment event, so that I can view all payments related to a specific fee structure.

#### Acceptance Criteria

1. THE System SHALL provide a filter dropdown for selecting payment events.
2. WHEN the Admin selects a payment event, THE System SHALL display only payment records linked to that event.
3. THE System SHALL show the count of filtered payment records.
4. THE System SHALL allow clearing the filter to show all payment records.
5. THE System SHALL maintain other active filters when applying the payment event filter.

### Requirement 12

**User Story:** As an admin, I want to filter payments by student, so that I can view all payment obligations for a specific student.

#### Acceptance Criteria

1. THE System SHALL provide a filter or search for selecting students.
2. WHEN the Admin selects a student, THE System SHALL display only payment records for that student.
3. THE System SHALL show the student's name and ID in the filter display.
4. THE System SHALL allow clearing the filter to show all payment records.
5. THE System SHALL maintain other active filters when applying the student filter.

### Requirement 13

**User Story:** As an admin, I want to filter payments by status, so that I can focus on pending or partially paid obligations.

#### Acceptance Criteria

1. THE System SHALL provide a filter for payment status with options: All, Pending, Partially Paid, Paid.
2. WHEN the Admin selects a status, THE System SHALL display only payment records with that status.
3. THE System SHALL show the count of payment records for each status option.
4. THE System SHALL allow selecting multiple status values simultaneously.
5. THE System SHALL maintain other active filters when applying the status filter.

### Requirement 14

**User Story:** As an admin, I want to filter payments by year level, so that I can view payment obligations for students in a specific academic year.

#### Acceptance Criteria

1. THE System SHALL provide a filter for year level with options: 1st Year, 2nd Year, 3rd Year, 4th Year.
2. WHEN the Admin selects a year level, THE System SHALL display only payment records for students in that year level.
3. THE System SHALL show the count of payment records for each year level.
4. THE System SHALL allow selecting multiple year levels simultaneously.
5. THE System SHALL maintain other active filters when applying the year level filter.

### Requirement 15

**User Story:** As an admin, I want the payments table to show the payment event name, so that I can identify which fee each payment belongs to without opening details.

#### Acceptance Criteria

1. THE System SHALL display the payment event name as a column in the payments table.
2. THE System SHALL make the payment event name clickable to view event details.
3. THE System SHALL sort the payments table by payment event name when the column header is clicked.
4. THE System SHALL truncate long payment event names with ellipsis and show full name on hover.
5. THE System SHALL display a placeholder or indicator if a payment record has no linked payment event.

### Requirement 16

**User Story:** As an admin, I want API endpoints for creating payment transactions, so that the frontend can submit new partial payments.

#### Acceptance Criteria

1. THE System SHALL provide a POST endpoint at /api/payment-transactions/ for creating new transactions.
2. THE System SHALL validate the payment record reference exists before creating a transaction.
3. THE System SHALL validate the transaction amount is positive and does not exceed remaining balance excessively.
4. THE System SHALL return the created transaction with updated payment record details in the response.
5. THE System SHALL return appropriate error messages for validation failures.

### Requirement 17

**User Story:** As an admin, I want API endpoints for listing transactions for a payment, so that the frontend can display transaction history.

#### Acceptance Criteria

1. THE System SHALL provide a GET endpoint at /api/payment-transactions/?payment={id} for listing transactions.
2. THE System SHALL return transactions sorted by date in descending order.
3. THE System SHALL include transaction details: amount, date, payment method, remarks, and created timestamp.
4. THE System SHALL support pagination for payment records with many transactions.
5. THE System SHALL return an empty list if no transactions exist for the payment record.

### Requirement 18

**User Story:** As an admin, I want the system to automatically update payment records after each transaction, so that I don't need to manually recalculate balances.

#### Acceptance Criteria

1. WHEN a payment transaction is created, THE System SHALL automatically update the parent payment record's amount paid.
2. WHEN a payment transaction is created, THE System SHALL automatically recalculate the remaining balance.
3. WHEN a payment transaction is created, THE System SHALL automatically update the payment status.
4. THE System SHALL use database triggers or application-level logic to ensure updates are atomic.
5. THE System SHALL log any errors that occur during automatic updates for troubleshooting.

### Requirement 19

**User Story:** As an admin, I want deleting a payment event to also remove linked payments and transactions, so that data remains consistent.

#### Acceptance Criteria

1. WHEN a payment event is deleted, THE System SHALL cascade delete all linked payment records.
2. WHEN a payment record is deleted, THE System SHALL cascade delete all linked payment transactions.
3. THE System SHALL display a confirmation dialog showing the count of payments and transactions that will be deleted.
4. THE System SHALL prevent deletion if any linked payment has status Paid and a configuration flag requires preservation.
5. THE System SHALL complete all deletions within a single database transaction to ensure consistency.

### Requirement 20

**User Story:** As an admin, I want to edit or delete payment transactions, so that I can correct mistakes or remove erroneous entries.

#### Acceptance Criteria

1. THE System SHALL provide an edit option for each payment transaction in the transaction history.
2. WHEN a transaction is edited, THE System SHALL recalculate the payment record's amount paid, remaining balance, and status.
3. THE System SHALL provide a delete option for each payment transaction with a confirmation dialog.
4. WHEN a transaction is deleted, THE System SHALL recalculate the payment record's amount paid, remaining balance, and status.
5. THE System SHALL validate that editing or deleting a transaction does not result in negative remaining balance.
