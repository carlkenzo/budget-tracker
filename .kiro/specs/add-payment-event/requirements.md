# Requirements Document

## Introduction

The Add Payment Event feature enables administrators to create payment fees (events) that can be applied to specific students or entire year levels within the Budget Tracker application. This feature extends the existing payment system by introducing a structured way to define payment obligations that automatically apply to targeted student groups, streamlining the fee management process for academic institutions.

## Glossary

- **System**: The Budget Tracker Application
- **Admin**: An authenticated user with administrative privileges who manages students, payments, and fees
- **Payment Event**: A defined fee structure that specifies an amount, description, and target recipients (specific students or year levels)
- **Year Level**: The academic year classification of a student (1st Year, 2nd Year, 3rd Year, 4th Year)
- **Target Recipients**: The students or year levels to whom a payment event applies
- **Payment Event Record**: An individual payment obligation created for a specific student based on a payment event
- **Event Status**: The current state of a payment event (active, inactive, completed)
- **Application Mode**: The method by which a payment event targets recipients (by specific students or by year level)

## Requirements

### Requirement 1

**User Story:** As an admin, I want to create a payment event with a name, amount, and description, so that I can define a new fee structure for students.

#### Acceptance Criteria

1. WHEN the Admin submits a payment event creation form with valid data, THE System SHALL create a new payment event record with the provided name, amount, and description.
2. THE System SHALL validate that the payment event amount is a positive decimal value not exceeding 9999999.99.
3. THE System SHALL validate that the payment event name is not empty and contains at least 3 characters.
4. IF the payment event name already exists for the same academic year, THEN THE System SHALL display a validation error message.
5. THE System SHALL store the creation timestamp and the admin user who created the payment event.

### Requirement 2

**User Story:** As an admin, I want to specify target recipients for a payment event by selecting specific students, so that the fee applies only to those students.

#### Acceptance Criteria

1. WHEN the Admin selects the application mode as specific students, THE System SHALL display a student selection interface.
2. THE System SHALL allow the Admin to select one or more students from the complete student list.
3. WHEN the Admin submits the payment event with selected students, THE System SHALL create individual payment event records for each selected student.
4. THE System SHALL validate that at least one student is selected when the application mode is specific students.
5. THE System SHALL display student information including student ID, full name, and year level in the selection interface.

### Requirement 3

**User Story:** As an admin, I want to specify target recipients for a payment event by selecting year levels, so that the fee applies to all students in those year levels.

#### Acceptance Criteria

1. WHEN the Admin selects the application mode as year levels, THE System SHALL display a year level selection interface.
2. THE System SHALL allow the Admin to select one or more year levels from the available options (1st Year, 2nd Year, 3rd Year, 4th Year).
3. WHEN the Admin submits the payment event with selected year levels, THE System SHALL create individual payment event records for all students currently enrolled in the selected year levels.
4. THE System SHALL validate that at least one year level is selected when the application mode is year levels.
5. THE System SHALL automatically apply the payment event to students matching the selected year levels at the time of creation.

### Requirement 4

**User Story:** As an admin, I want to view a list of all created payment events, so that I can track and manage existing fee structures.

#### Acceptance Criteria

1. THE System SHALL display a list of all payment events with their name, amount, target recipients count, and creation date.
2. THE System SHALL allow the Admin to filter payment events by application mode (specific students or year levels).
3. THE System SHALL allow the Admin to search payment events by name or description.
4. THE System SHALL display the total number of students affected by each payment event.
5. THE System SHALL sort payment events by creation date in descending order by default.

### Requirement 5

**User Story:** As an admin, I want to view detailed information about a payment event, so that I can see which students are affected and their payment status.

#### Acceptance Criteria

1. WHEN the Admin selects a payment event from the list, THE System SHALL display the complete payment event details including name, amount, description, and application mode.
2. THE System SHALL display a list of all students affected by the payment event with their payment status.
3. THE System SHALL show the count of students with pending, completed, and failed payment statuses for the event.
4. THE System SHALL allow the Admin to filter the affected students list by payment status.
5. THE System SHALL display student information including student ID, full name, year level, and payment status.

### Requirement 6

**User Story:** As an admin, I want to edit an existing payment event, so that I can update the fee details when requirements change.

#### Acceptance Criteria

1. WHEN the Admin submits an update to a payment event with valid data, THE System SHALL update the payment event name, amount, and description.
2. THE System SHALL prevent modification of the application mode and target recipients after the payment event is created.
3. THE System SHALL validate the updated amount using the same validation rules as creation.
4. THE System SHALL update the modification timestamp when changes are saved.
5. IF any student has already completed payment for the event, THEN THE System SHALL display a warning message before allowing the update.

### Requirement 7

**User Story:** As an admin, I want to delete a payment event, so that I can remove fees that are no longer applicable.

#### Acceptance Criteria

1. WHEN the Admin requests to delete a payment event, THE System SHALL display a confirmation dialog with the number of affected students.
2. WHEN the Admin confirms deletion, THE System SHALL remove the payment event and all associated payment event records.
3. IF any student has completed payment for the event, THEN THE System SHALL prevent deletion and display an error message.
4. THE System SHALL allow deletion only if all associated payment event records have pending or failed status.
5. WHEN deletion is successful, THE System SHALL display a success message and refresh the payment events list.

### Requirement 8

**User Story:** As an admin, I want the system to track individual payment obligations created from payment events, so that I can monitor payment status for each student.

#### Acceptance Criteria

1. WHEN a payment event is created, THE System SHALL generate individual payment event records for each target student with a pending status.
2. THE System SHALL link each payment event record to both the payment event and the specific student.
3. THE System SHALL store the amount, due date, and status for each payment event record.
4. WHEN a student makes a payment, THE System SHALL allow updating the payment event record status to completed.
5. THE System SHALL maintain the payment event record history even if the parent payment event is modified.
