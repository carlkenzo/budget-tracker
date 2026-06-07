# Design Document

## Overview

The Add Payment Event feature introduces a new payment management system that allows administrators to create fee structures (payment events) and automatically apply them to targeted student groups. The feature consists of two main models: `PaymentEvent` (the fee template) and `PaymentEventRecord` (individual student obligations). This design integrates seamlessly with the existing Student, Payment, and Fee models while providing a more flexible and automated approach to fee management.

## Architecture

### System Components

The feature follows the existing Django REST Framework architecture with a clear separation of concerns:

1. **Data Layer**: Django ORM models for PaymentEvent and PaymentEventRecord
2. **Business Logic Layer**: Django REST Framework serializers with validation logic
3. **API Layer**: ViewSets providing RESTful endpoints
4. **Frontend Layer**: React components for UI interactions

### Integration Points

- **Student Model**: PaymentEventRecord links to existing Student model via foreign key
- **Authentication**: Uses existing JWT authentication system
- **Permissions**: Leverages existing IsAuthenticated permission class
- **Database**: Extends existing MySQL database schema

## Components and Interfaces

### Backend Components

#### 1. Models (backend/api/models.py)

**PaymentEvent Model**
```python
class PaymentEvent(models.Model):
    APPLICATION_MODE_CHOICES = [
        ('students', 'Specific Students'),
        ('year_levels', 'Year Levels'),
    ]
    
    event_name = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(blank=True)
    academic_year = models.CharField(max_length=20)
    application_mode = models.CharField(max_length=20, choices=APPLICATION_MODE_CHOICES)
    target_year_levels = models.JSONField(null=True, blank=True)  # Stores list of year levels
    due_date = models.DateField()
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

**PaymentEventRecord Model**
```python
class PaymentEventRecord(models.Model):
    RECORD_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    ]
    
    payment_event = models.ForeignKey(PaymentEvent, on_delete=models.CASCADE, related_name='records')
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='payment_event_records')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=RECORD_STATUS_CHOICES, default='pending')
    payment = models.ForeignKey(Payment, on_delete=models.SET_NULL, null=True, blank=True, related_name='event_records')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

**Model Relationships**:
- PaymentEvent → User (many-to-one): Tracks who created the event
- PaymentEventRecord → PaymentEvent (many-to-one): Links records to their parent event
- PaymentEventRecord → Student (many-to-one): Links records to specific students
- PaymentEventRecord → Payment (one-to-one, optional): Links to actual payment when completed

**Database Indexes**:
- PaymentEvent: academic_year, application_mode, created_at
- PaymentEventRecord: payment_event + student (composite), status, due_date

#### 2. Serializers (backend/api/serializers.py)

**PaymentEventSerializer**
- Handles validation for event_name (min 3 characters, uniqueness per academic year)
- Validates amount (positive, max 9999999.99)
- Validates academic_year format (YYYY-YYYY)
- Validates application_mode and corresponding target data
- Includes computed fields: affected_students_count, status_summary

**PaymentEventRecordSerializer**
- Validates status transitions
- Includes nested student data (read-only)
- Includes nested payment event data (read-only)
- Validates amount consistency with parent event

**PaymentEventCreateSerializer**
- Extends PaymentEventSerializer
- Accepts target_students (list of student IDs) or target_year_levels (list of year levels)
- Validates that exactly one targeting method is provided
- Handles bulk creation of PaymentEventRecords in create() method

#### 3. ViewSets (backend/api/views.py)

**PaymentEventViewSet**
- Endpoints:
  - GET /api/payment-events/ - List all payment events
  - POST /api/payment-events/ - Create new payment event
  - GET /api/payment-events/{id}/ - Retrieve payment event details
  - PUT /api/payment-events/{id}/ - Update payment event
  - PATCH /api/payment-events/{id}/ - Partial update
  - DELETE /api/payment-events/{id}/ - Delete payment event
  - GET /api/payment-events/{id}/records/ - List records for specific event
  - GET /api/payment-events/{id}/summary/ - Get status summary

- Filtering: application_mode, academic_year
- Search: event_name, description
- Ordering: created_at, due_date, amount

**PaymentEventRecordViewSet**
- Endpoints:
  - GET /api/payment-event-records/ - List all records
  - GET /api/payment-event-records/{id}/ - Retrieve record details
  - PATCH /api/payment-event-records/{id}/ - Update record status
  - POST /api/payment-event-records/{id}/mark-paid/ - Mark as completed

- Filtering: payment_event, student, status
- Search: student name, student ID
- Ordering: due_date, created_at

#### 4. Business Logic

**Payment Event Creation Flow**:
1. Validate payment event data
2. Create PaymentEvent instance
3. Determine target students:
   - If application_mode = 'students': Use provided student IDs
   - If application_mode = 'year_levels': Query students by year_level
4. Bulk create PaymentEventRecord instances for all target students
5. Return created payment event with affected_students_count

**Payment Event Update Flow**:
1. Validate that application_mode and targets are not being modified
2. Check if any records have 'completed' status
3. If completed records exist, include warning in response
4. Update event_name, amount, description, due_date
5. Optionally update existing pending records with new amount/due_date

**Payment Event Deletion Flow**:
1. Check if any associated records have 'completed' status
2. If completed records exist, prevent deletion and return error
3. If all records are pending/failed/cancelled, allow deletion
4. Cascade delete all associated PaymentEventRecord instances

**Record Status Update Flow**:
1. Validate status transition (pending → completed/failed, failed → pending)
2. If marking as completed, optionally link to Payment record
3. Update status and timestamp
4. Return updated record

### Frontend Components

#### 1. PaymentEventList Component
- Displays table of all payment events
- Includes filters for application_mode and academic_year
- Search functionality for event name
- Shows affected students count and status summary
- Action buttons: View Details, Edit, Delete

#### 2. PaymentEventForm Component
- Form for creating/editing payment events
- Fields: event_name, amount, description, academic_year, due_date
- Application mode selector (radio buttons)
- Conditional rendering:
  - If 'students': Multi-select dropdown with student search
  - If 'year_levels': Checkbox group for year levels
- Validation feedback
- Submit and Cancel buttons

#### 3. PaymentEventDetail Component
- Displays complete payment event information
- Shows status summary (pending/completed/failed counts)
- Lists all affected students with their payment status
- Filter students by status
- Action buttons: Edit Event, Delete Event, Export List

#### 4. PaymentEventRecordList Component
- Table showing individual student payment obligations
- Columns: Student ID, Name, Year Level, Amount, Due Date, Status
- Filter by status
- Action: Update Status (for pending records)

## Data Models

### PaymentEvent
```
{
  id: integer (PK),
  event_name: string (max 200),
  amount: decimal (10,2),
  description: text,
  academic_year: string (format: YYYY-YYYY),
  application_mode: enum ['students', 'year_levels'],
  target_year_levels: json (nullable),
  due_date: date,
  created_by: integer (FK to User),
  created_at: datetime,
  updated_at: datetime
}
```

### PaymentEventRecord
```
{
  id: integer (PK),
  payment_event: integer (FK to PaymentEvent),
  student: integer (FK to Student),
  amount: decimal (10,2),
  due_date: date,
  status: enum ['pending', 'completed', 'failed', 'cancelled'],
  payment: integer (FK to Payment, nullable),
  notes: text,
  created_at: datetime,
  updated_at: datetime
}
```

### API Request/Response Examples

**Create Payment Event (by students)**
```json
POST /api/payment-events/
{
  "event_name": "Laboratory Fee - Physics",
  "amount": 1500.00,
  "description": "Physics laboratory fee for semester 1",
  "academic_year": "2024-2025",
  "application_mode": "students",
  "target_students": [1, 2, 3, 5, 8],
  "due_date": "2025-02-15"
}
```

**Create Payment Event (by year levels)**
```json
POST /api/payment-events/
{
  "event_name": "Registration Fee",
  "amount": 500.00,
  "description": "Annual registration fee",
  "academic_year": "2024-2025",
  "application_mode": "year_levels",
  "target_year_levels": ["1st Year", "2nd Year"],
  "due_date": "2025-01-31"
}
```

**Response**
```json
{
  "id": 1,
  "event_name": "Registration Fee",
  "amount": "500.00",
  "description": "Annual registration fee",
  "academic_year": "2024-2025",
  "application_mode": "year_levels",
  "target_year_levels": ["1st Year", "2nd Year"],
  "due_date": "2025-01-31",
  "affected_students_count": 45,
  "created_by": {
    "id": 1,
    "username": "admin"
  },
  "created_at": "2024-11-28T10:30:00Z",
  "updated_at": "2024-11-28T10:30:00Z"
}
```

## Error Handling

### Validation Errors

1. **Invalid Amount**: Return 400 with message "Amount must be a positive value not exceeding 9999999.99"
2. **Invalid Event Name**: Return 400 with message "Event name must be at least 3 characters"
3. **Duplicate Event Name**: Return 400 with message "A payment event with this name already exists for academic year {year}"
4. **Invalid Academic Year**: Return 400 with message "Academic year must be in format YYYY-YYYY"
5. **Missing Targets**: Return 400 with message "At least one student or year level must be selected"
6. **Invalid Application Mode**: Return 400 with message "Application mode must be either 'students' or 'year_levels'"

### Business Logic Errors

1. **Delete with Completed Payments**: Return 400 with message "Cannot delete payment event with completed payments. {count} students have already paid."
2. **Update Restricted Fields**: Return 400 with message "Cannot modify application mode or target recipients after creation"
3. **Invalid Status Transition**: Return 400 with message "Cannot transition from {old_status} to {new_status}"
4. **Student Not Found**: Return 404 with message "One or more selected students do not exist"

### System Errors

1. **Database Connection**: Return 500 with message "Database connection error. Please try again later."
2. **Bulk Creation Failure**: Return 500 with message "Failed to create payment records. Transaction rolled back."

### Frontend Error Handling

- Display validation errors inline on form fields
- Show toast notifications for successful operations
- Display confirmation dialogs for destructive actions (delete)
- Show warning messages when updating events with completed payments
- Provide retry mechanism for network errors

## Testing Strategy

### Unit Tests

**Model Tests** (backend/api/tests/test_models.py):
- Test PaymentEvent creation with valid data
- Test PaymentEvent validation (amount, event_name, academic_year)
- Test PaymentEventRecord creation and relationships
- Test cascade deletion behavior
- Test status field choices

**Serializer Tests** (backend/api/tests/test_serializers.py):
- Test PaymentEventSerializer validation rules
- Test PaymentEventCreateSerializer with student targets
- Test PaymentEventCreateSerializer with year level targets
- Test PaymentEventRecordSerializer validation
- Test computed fields (affected_students_count)

**ViewSet Tests** (backend/api/tests/test_views.py):
- Test payment event creation endpoint
- Test payment event list with filters
- Test payment event detail retrieval
- Test payment event update endpoint
- Test payment event deletion with various scenarios
- Test payment event record endpoints
- Test authentication and permissions

### Integration Tests

**End-to-End Scenarios** (backend/api/tests/test_integration.py):
1. Create payment event for specific students → Verify records created
2. Create payment event for year levels → Verify all students in year level have records
3. Update payment event → Verify records remain unchanged
4. Delete payment event with pending records → Verify successful deletion
5. Attempt to delete payment event with completed records → Verify prevention
6. Mark payment event record as completed → Verify status update

### Frontend Tests

**Component Tests**:
- Test PaymentEventForm validation
- Test student selection interface
- Test year level selection interface
- Test PaymentEventList filtering and search
- Test PaymentEventDetail display and actions

**Integration Tests**:
- Test complete payment event creation flow
- Test payment event update flow
- Test payment event deletion flow
- Test error handling and user feedback

### Test Data Requirements

- Minimum 20 test students across all year levels
- Test users with admin permissions
- Sample payment events with various application modes
- Sample payment event records with different statuses

## Design Decisions and Rationales

### 1. Separate PaymentEvent and PaymentEventRecord Models

**Decision**: Create two separate models instead of a single model with many-to-many relationship.

**Rationale**: 
- Allows tracking individual payment status per student
- Enables linking to actual Payment records
- Provides flexibility for future enhancements (partial payments, installments)
- Maintains clear audit trail

### 2. JSONField for target_year_levels

**Decision**: Store year levels as JSON array instead of separate many-to-many table.

**Rationale**:
- Year levels are static and limited (only 4 options)
- No need for complex queries on this field
- Simplifies data model
- Reduces database joins

### 3. Immutable Targets After Creation

**Decision**: Prevent modification of application_mode and targets after payment event creation.

**Rationale**:
- Maintains data integrity
- Prevents confusion about which students should be affected
- Simplifies audit trail
- If targets need to change, admin can create new event

### 4. Soft Validation on Updates with Completed Payments

**Decision**: Allow updates to payment events with completed payments but show warning.

**Rationale**:
- Provides flexibility for correcting mistakes
- Doesn't affect already completed payments
- Warning ensures admin is aware of implications
- Prevents blocking legitimate updates

### 5. Cascade Delete for Records

**Decision**: When payment event is deleted, cascade delete all associated records (if allowed).

**Rationale**:
- Records have no meaning without parent event
- Prevents orphaned data
- Simplifies data cleanup
- Protection mechanism (completed payments) prevents accidental data loss

### 6. Bulk Creation in Single Transaction

**Decision**: Create all PaymentEventRecord instances in a single database transaction.

**Rationale**:
- Ensures atomicity (all or nothing)
- Improves performance for large student groups
- Prevents partial creation scenarios
- Simplifies error handling
