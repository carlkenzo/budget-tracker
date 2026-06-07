# Requirements Document

## Introduction

This feature enhances the Payment Event Detail page to enable staff users to update individual student payment statuses and export payment records in multiple formats. The system will provide an intuitive interface for managing payment records within a payment event context, including the ability to record partial payments, update payment statuses, and generate exportable reports for printing and record-keeping purposes.

## Glossary

- **Payment Event Management System**: The web application component that allows authorized users to view and manage payment events and associated student payment records
- **Payment Record**: A database entry representing a single student's payment obligation for a specific payment event
- **Payment Status**: The current state of a payment record (pending, completed, failed, cancelled, or partially_paid)
- **Partial Payment**: A payment where the amount paid is less than the total amount due
- **Export Service**: The backend service responsible for generating payment reports in various formats (PDF, CSV, Excel)
- **Bulk Update**: An operation that modifies multiple payment records simultaneously
- **Payment Transaction**: A record of a payment action including amount, date, and method
- **Staff User**: An authenticated user with permissions to manage payment events and update payment records

## Requirements

### Requirement 1

**User Story:** As a staff user, I want to update individual student payment statuses from the payment event detail page, so that I can keep accurate records of who has paid without navigating away from the event view

#### Acceptance Criteria

1. WHEN a staff user views the payment event detail page, THE Payment Event Management System SHALL display an "Update Payment" action button for each student record in the affected students table
2. WHEN a staff user clicks the "Update Payment" button for a student record, THE Payment Event Management System SHALL display a modal dialog with the current payment details and editable fields
3. THE Payment Event Management System SHALL display the following fields in the update payment modal: student name, student ID, current amount due, amount paid, payment date, payment method, and payment status
4. WHEN a staff user enters an amount paid that is less than the amount due, THE Payment Event Management System SHALL automatically set the payment status to "partially_paid"
5. WHEN a staff user enters an amount paid that equals or exceeds the amount due, THE Payment Event Management System SHALL automatically set the payment status to "completed"
6. WHEN a staff user submits valid payment update data, THE Payment Event Management System SHALL save the changes to the database and refresh the payment records list
7. WHEN a staff user submits valid payment update data, THE Payment Event Management System SHALL display a success notification message
8. IF the payment update fails due to validation errors, THEN THE Payment Event Management System SHALL display specific error messages for each invalid field
9. IF the payment update fails due to server errors, THEN THE Payment Event Management System SHALL display a user-friendly error message and retain the entered data in the modal

### Requirement 2

**User Story:** As a staff user, I want to see which students have fully paid, partially paid, or not paid at all, so that I can quickly identify who still owes money

#### Acceptance Criteria

1. THE Payment Event Management System SHALL display a "partially_paid" status option in the status filter dropdown
2. WHEN a payment record has a status of "partially_paid", THE Payment Event Management System SHALL display the status badge with a distinct color (orange/amber) to differentiate it from other statuses
3. THE Payment Event Management System SHALL display both the amount paid and amount due in the student records table for records with "partially_paid" status
4. WHEN the status summary cards are displayed, THE Payment Event Management System SHALL include a separate card showing the count of partially paid records
5. THE Payment Event Management System SHALL calculate and display the total amount collected and total amount outstanding in the status summary section
6. WHEN a staff user filters by "partially_paid" status, THE Payment Event Management System SHALL display only records where the amount paid is greater than zero and less than the amount due

### Requirement 3

**User Story:** As a staff user, I want to export the payment records list to PDF or CSV format, so that I can print reports or share them with other departments

#### Acceptance Criteria

1. WHEN a staff user views the payment event detail page, THE Payment Event Management System SHALL display an "Export" button in the page header near the edit and delete buttons
2. WHEN a staff user clicks the "Export" button, THE Payment Event Management System SHALL display a dropdown menu with export format options: PDF, CSV, and Excel
3. WHEN a staff user selects the PDF export option, THE Payment Event Management System SHALL generate a formatted PDF document containing the event details, status summary, and filtered student records
4. WHEN a staff user selects the CSV export option, THE Payment Event Management System SHALL generate a CSV file containing all visible student records with columns for student ID, name, year level, amount due, amount paid, payment date, and status
5. WHEN a staff user selects the Excel export option, THE Payment Event Management System SHALL generate an Excel file with formatted columns and headers matching the CSV structure
6. THE Payment Event Management System SHALL respect the current status filter when generating exports, including only the filtered records
7. WHEN the export generation is successful, THE Payment Event Management System SHALL trigger a file download with a filename format of "payment-event-{event_name}-{date}.{extension}"
8. IF the export generation fails, THEN THE Payment Event Management System SHALL display an error notification message
9. THE Payment Event Management System SHALL include the export generation timestamp and staff user name in the PDF footer

### Requirement 4

**User Story:** As a staff user, I want to record payment transactions with details like payment method and date, so that I have a complete audit trail of all payments received

#### Acceptance Criteria

1. WHEN a staff user updates a payment record, THE Payment Event Management System SHALL save a payment transaction record with the amount, payment date, payment method, and timestamp
2. THE Payment Event Management System SHALL provide a dropdown field for payment method with options: Cash, Check, Bank Transfer, Online Payment, and Other
3. THE Payment Event Management System SHALL provide a date picker field for payment date with the current date as the default value
4. THE Payment Event Management System SHALL allow staff users to add optional notes to each payment transaction
5. WHEN a staff user views the payment update modal for a record with existing transactions, THE Payment Event Management System SHALL display a transaction history section showing all previous payment transactions
6. THE Payment Event Management System SHALL display each transaction with the date, amount, payment method, and the user who recorded it
7. THE Payment Event Management System SHALL calculate and display the total amount paid across all transactions for the payment record

### Requirement 5

**User Story:** As a staff user, I want to update multiple student payment statuses at once, so that I can efficiently process batch payments

#### Acceptance Criteria

1. WHEN a staff user views the affected students table, THE Payment Event Management System SHALL display a checkbox in the first column of each row
2. WHEN a staff user views the affected students table, THE Payment Event Management System SHALL display a "Select All" checkbox in the table header
3. WHEN a staff user selects one or more student records, THE Payment Event Management System SHALL display a bulk actions toolbar above the table
4. THE Payment Event Management System SHALL provide a "Bulk Update Status" button in the bulk actions toolbar
5. WHEN a staff user clicks the "Bulk Update Status" button, THE Payment Event Management System SHALL display a modal dialog with fields to update the selected records
6. THE Payment Event Management System SHALL allow staff users to set a common payment status, payment date, and payment method for all selected records
7. WHEN a staff user submits the bulk update, THE Payment Event Management System SHALL update all selected records and refresh the table
8. WHEN a staff user submits the bulk update, THE Payment Event Management System SHALL display a success message indicating the number of records updated
9. IF any records fail to update during bulk update, THEN THE Payment Event Management System SHALL display a summary of successful and failed updates with error details

### Requirement 6

**User Story:** As a staff user, I want the payment records to update in real-time after I make changes, so that I always see the most current information

#### Acceptance Criteria

1. WHEN a staff user successfully updates a payment record, THE Payment Event Management System SHALL refresh the affected students table without requiring a full page reload
2. WHEN a staff user successfully updates a payment record, THE Payment Event Management System SHALL update the status summary cards to reflect the new counts
3. WHEN a staff user successfully updates a payment record, THE Payment Event Management System SHALL update the total amount collected and outstanding figures
4. THE Payment Event Management System SHALL maintain the current status filter selection after updating payment records
5. THE Payment Event Management System SHALL maintain the current scroll position in the table after updating payment records
6. WHEN multiple payment records are updated via bulk update, THE Payment Event Management System SHALL refresh all affected data in a single operation
