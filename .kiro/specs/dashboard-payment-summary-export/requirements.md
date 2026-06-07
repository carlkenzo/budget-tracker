# Requirements Document

## Introduction

This document defines the requirements for adding a CSV export feature to the Dashboard page. The feature will allow users to export a comprehensive summary report of all students' payment events, providing a consolidated view of payment statuses across all payment events in the system. This serves as a financial report summary for administrative and auditing purposes.

## Glossary

- **Dashboard**: The main overview page of the Budget Tracker application displaying key statistics and recent payment activity.
- **Payment Event**: A defined fee or payment obligation (e.g., tuition, laboratory fees) that applies to specific students or year levels.
- **Payment Event Record**: An individual student's payment obligation for a specific payment event, tracking amount due, amount paid, and status.
- **Payment Summary Report**: A CSV export containing aggregated payment information for all students across all payment events.
- **CSV**: Comma-Separated Values file format used for data export.

## Requirements

### Requirement 1: Export Button Placement

**User Story:** As an administrator, I want to see an export button on the Dashboard page, so that I can easily access the payment summary export feature.

#### Acceptance Criteria

1. WHEN the Dashboard page loads, THE Dashboard SHALL display an "Export Summary" button in the header section near the existing Refresh button.
2. THE Dashboard SHALL render the export button with consistent styling matching the existing JPCS design system (gradient blue styling with hover effects).
3. WHEN the user hovers over the export button, THE Dashboard SHALL display a tooltip indicating "Export all students' payment summary to CSV".

### Requirement 2: Payment Summary Data Aggregation

**User Story:** As an administrator, I want the export to include comprehensive payment data for all students, so that I can have a complete financial overview.

#### Acceptance Criteria

1. WHEN the export is triggered, THE System SHALL aggregate payment data from all PaymentEventRecord entries in the database.
2. THE System SHALL include the following fields for each record in the export: Student ID, Student Name, Year Level, Program, Payment Event Name, Academic Year, Amount Due, Amount Paid, Remaining Balance, Status, and Due Date.
3. THE System SHALL sort the exported data by Student Name (ascending) and then by Payment Event Name (ascending).
4. THE System SHALL include all payment event records regardless of their status (pending, partially_paid, completed, failed, cancelled).

### Requirement 3: CSV File Generation

**User Story:** As an administrator, I want the export to generate a properly formatted CSV file, so that I can open it in spreadsheet applications.

#### Acceptance Criteria

1. WHEN the export completes, THE System SHALL generate a CSV file with proper column headers matching the field names.
2. THE System SHALL format currency values with two decimal places in the CSV output.
3. THE System SHALL format dates in YYYY-MM-DD format for consistency and sorting.
4. THE System SHALL name the downloaded file using the pattern "payment-summary-report-{YYYY-MM-DD}.csv" where the date is the export date.

### Requirement 4: Export Progress Indication

**User Story:** As an administrator, I want to see feedback during the export process, so that I know the system is working.

#### Acceptance Criteria

1. WHEN the export button is clicked, THE Dashboard SHALL display a loading spinner on the button.
2. WHILE the export is in progress, THE Dashboard SHALL disable the export button to prevent duplicate requests.
3. WHEN the export completes successfully, THE Dashboard SHALL display a success toast notification with the number of records exported.
4. IF the export fails, THEN THE Dashboard SHALL display an error toast notification with a descriptive error message.

### Requirement 5: Backend API Endpoint

**User Story:** As a developer, I want a dedicated API endpoint for the payment summary export, so that the frontend can request the aggregated data.

#### Acceptance Criteria

1. THE System SHALL provide a GET endpoint at `/api/dashboard/export-summary/` that returns CSV data.
2. THE System SHALL require authentication for the export endpoint.
3. WHEN the endpoint is called, THE System SHALL return a response with Content-Type "text/csv" and appropriate Content-Disposition header for file download.
4. IF no payment records exist, THEN THE System SHALL return an empty CSV with only headers.

### Requirement 6: Summary Statistics Row

**User Story:** As an administrator, I want the export to include summary totals, so that I can quickly see the overall financial picture.

#### Acceptance Criteria

1. THE System SHALL append a summary row at the end of the CSV containing totals for Amount Due, Amount Paid, and Remaining Balance columns.
2. THE System SHALL label the summary row clearly with "TOTAL" in the Student Name column.
3. THE System SHALL leave non-numeric columns empty in the summary row.
