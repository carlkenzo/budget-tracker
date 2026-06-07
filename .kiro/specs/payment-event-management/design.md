# Design Document

## Overview

The Payment Event Management feature enhances the existing Payment Event Detail page to provide comprehensive payment tracking and management capabilities. This feature enables staff users to update individual student payment statuses, record payment transactions with full audit trails, perform bulk updates, and export payment data in multiple formats (PDF, CSV, Excel) for reporting and record-keeping.

The design follows a modal-based interaction pattern for payment updates, maintains real-time data synchronization, and integrates seamlessly with the existing payment event infrastructure. The export functionality leverages backend report generation services to produce formatted documents suitable for printing and sharing.

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                          │
├─────────────────────────────────────────────────────────────┤
│  PaymentEventDetail Page (Enhanced)                          │
│  ├── UpdatePaymentModal Component                            │
│  ├── BulkUpdateModal Component                               │
│  ├── ExportDropdown Component                                │
│  └── TransactionHistory Component                            │
├─────────────────────────────────────────────────────────────┤
│  Services Layer                                              │
│  ├── paymentEventService (Enhanced)                          │
│  └── exportService (New)                                     │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/REST API
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Django)                          │
├─────────────────────────────────────────────────────────────┤
│  API Views                                                   │
│  ├── PaymentEventRecordViewSet (Enhanced)                    │
│  └── PaymentEventExportView (New)                            │
├─────────────────────────────────────────────────────────────┤
│  Services Layer                                              │
│  ├── PaymentUpdateService                                    │
│  └── ExportService (PDF, CSV, Excel)                         │
├─────────────────────────────────────────────────────────────┤
│  Models                                                      │
│  ├── PaymentEventRecord (Enhanced)                           │
│  ├── PaymentTransaction (Existing)                           │
│  └── Payment (Existing)                                      │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

#### Payment Update Flow
```
User clicks "Update Payment" 
  → Modal opens with current data
  → User enters payment details
  → Frontend validates input
  → POST /api/payment-event-records/{id}/update-payment/
  → Backend validates and creates PaymentTransaction
  → Backend updates Payment and PaymentEventRecord
  → Backend returns updated data
  → Frontend refreshes table and summary cards
  → Success notification displayed
```

#### Export Flow
```
User clicks "Export" → Selects format (PDF/CSV/Excel)
  → GET /api/payment-events/{id}/export/?format={format}&status={filter}
  → Backend queries filtered records
  → Backend generates formatted document
  → Backend returns file stream
  → Frontend triggers download
  → Success notification displayed
```

## Components and Interfaces

### Frontend Components

#### 1. UpdatePaymentModal Component

**Purpose**: Modal dialog for updating individual student payment records

**Props**:
```javascript
{
  isOpen: boolean,
  onClose: () => void,
  onSuccess: () => void,
  record: PaymentEventRecord,
  paymentEvent: PaymentEvent
}
```

**State**:
```javascript
{
  formData: {
    amountPaid: number,
    paymentDate: Date,
    paymentMethod: string,
    referenceNumber: string,
    remarks: string
  },
  errors: object,
  isSubmitting: boolean,
  showTransactionHistory: boolean,
  transactions: Array<PaymentTransaction>
}
```

**Key Features**:
- Auto-calculate remaining balance as user types
- Auto-set status based on amount paid (partial/complete)
- Display transaction history for records with existing payments
- Real-time validation with error messages
- Prevent submission if validation fails

#### 2. BulkUpdateModal Component

**Purpose**: Modal dialog for updating multiple payment records simultaneously

**Props**:
```javascript
{
  isOpen: boolean,
  onClose: () => void,
  onSuccess: (count: number) => void,
  selectedRecords: Array<PaymentEventRecord>,
  paymentEvent: PaymentEvent
}
```

**State**:
```javascript
{
  formData: {
    status: string,
    paymentDate: Date,
    paymentMethod: string,
    amountPaid: number,
    applyToAll: boolean
  },
  errors: object,
  isSubmitting: boolean,
  progress: {
    total: number,
    completed: number,
    failed: number
  }
}
```

**Key Features**:
- Show count of selected records
- Option to apply same amount to all or mark as paid
- Progress indicator during bulk operation
- Summary of successful/failed updates
- Ability to retry failed updates

#### 3. ExportDropdown Component

**Purpose**: Dropdown menu for selecting export format

**Props**:
```javascript
{
  paymentEventId: number,
  currentFilter: string,
  recordCount: number
}
```

**State**:
```javascript
{
  isOpen: boolean,
  isExporting: boolean,
  exportFormat: string
}
```

**Export Options**:
- PDF: Formatted report with event details, summary, and student list
- CSV: Raw data export for spreadsheet analysis
- Excel: Formatted spreadsheet with headers and styling

#### 4. TransactionHistory Component

**Purpose**: Display list of payment transactions for a payment record

**Props**:
```javascript
{
  transactions: Array<PaymentTransaction>,
  totalAmountDue: number
}
```

**Display**:
- Transaction date, amount, method
- Running total of amount paid
- User who recorded each transaction
- Reference numbers and remarks

### Backend API Endpoints

#### 1. Update Payment Record

**Endpoint**: `POST /api/payment-event-records/{id}/update-payment/`

**Request Body**:
```json
{
  "amount_paid": 5000.00,
  "payment_date": "2024-11-28",
  "payment_method": "cash",
  "reference_number": "REF-2024-001",
  "remarks": "First installment payment"
}
```

**Response**:
```json
{
  "id": 123,
  "payment_event": 45,
  "student": 67,
  "student_data": {
    "student_id": "2024-001",
    "full_name": "Juan Dela Cruz",
    "year_level": "1st Year"
  },
  "amount": 10000.00,
  "amount_paid": 5000.00,
  "remaining_balance": 5000.00,
  "status": "partially_paid",
  "due_date": "2024-12-31",
  "payment": 89,
  "transaction": {
    "id": 234,
    "amount_paid": 5000.00,
    "payment_date": "2024-11-28",
    "payment_method": "cash",
    "reference_number": "REF-2024-001",
    "created_by": "admin"
  },
  "updated_at": "2024-11-28T10:30:00Z"
}
```

**Business Logic**:
1. Validate payment record exists and is in valid state
2. Create PaymentTransaction record
3. Update or create Payment record
4. Calculate new amount_paid (sum of all transactions)
5. Calculate remaining_balance
6. Update status based on amount_paid:
   - `pending`: amount_paid = 0
   - `partially_paid`: 0 < amount_paid < amount_due
   - `completed`: amount_paid >= amount_due
7. Update PaymentEventRecord status
8. Return updated record with transaction details

#### 2. Bulk Update Payment Records

**Endpoint**: `POST /api/payment-event-records/bulk-update/`

**Request Body**:
```json
{
  "record_ids": [123, 124, 125],
  "update_data": {
    "status": "completed",
    "payment_date": "2024-11-28",
    "payment_method": "bank_transfer",
    "amount_paid": 10000.00,
    "remarks": "Bulk payment processing"
  }
}
```

**Response**:
```json
{
  "success": true,
  "updated_count": 3,
  "failed_count": 0,
  "results": [
    {
      "record_id": 123,
      "status": "success",
      "transaction_id": 234
    },
    {
      "record_id": 124,
      "status": "success",
      "transaction_id": 235
    },
    {
      "record_id": 125,
      "status": "success",
      "transaction_id": 236
    }
  ],
  "errors": []
}
```

**Business Logic**:
1. Validate all record IDs exist
2. Process each record in a database transaction
3. For each record:
   - Create PaymentTransaction
   - Update Payment and PaymentEventRecord
   - Track success/failure
4. Return summary with detailed results
5. Rollback on critical errors, continue on individual failures

#### 3. Export Payment Records

**Endpoint**: `GET /api/payment-events/{id}/export/`

**Query Parameters**:
- `format`: pdf | csv | excel (required)
- `status`: Filter by status (optional)

**Response**: File download with appropriate content-type

**PDF Format**:
- Header: Event name, academic year, due date
- Summary section: Total students, status breakdown, amounts
- Table: Student ID, Name, Year Level, Amount Due, Amount Paid, Balance, Status
- Footer: Generated date, generated by user

**CSV Format**:
```csv
Student ID,Full Name,Year Level,Amount Due,Amount Paid,Remaining Balance,Status,Due Date
2024-001,Juan Dela Cruz,1st Year,10000.00,5000.00,5000.00,partially_paid,2024-12-31
2024-002,Maria Santos,1st Year,10000.00,10000.00,0.00,completed,2024-12-31
```

**Excel Format**:
- Formatted headers with bold text
- Colored status cells (green=completed, yellow=partial, red=pending)
- Auto-sized columns
- Summary sheet with charts (optional)

#### 4. Enhanced Summary Endpoint

**Endpoint**: `GET /api/payment-events/{id}/summary/`

**Response** (Enhanced):
```json
{
  "total_students": 45,
  "pending_count": 20,
  "partially_paid_count": 15,
  "completed_count": 8,
  "failed_count": 2,
  "cancelled_count": 0,
  "total_amount_due": 450000.00,
  "total_amount_collected": 285000.00,
  "total_outstanding": 165000.00,
  "collection_rate": 63.33
}
```

## Data Models

### Enhanced PaymentEventRecord Model

```python
class PaymentEventRecord(models.Model):
    RECORD_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('partially_paid', 'Partially Paid'),  # NEW
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    ]
    
    payment_event = models.ForeignKey(PaymentEvent, on_delete=models.CASCADE)
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # NEW
    remaining_balance = models.DecimalField(max_digits=10, decimal_places=2)  # NEW
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=RECORD_STATUS_CHOICES)
    payment = models.ForeignKey(Payment, on_delete=models.SET_NULL, null=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def calculate_remaining_balance(self):
        """Calculate remaining balance from payment transactions"""
        if self.payment:
            return self.amount - self.payment.amount_paid
        return self.amount
    
    def update_from_payment(self):
        """Sync status and amounts from linked Payment record"""
        if self.payment:
            self.amount_paid = self.payment.amount_paid
            self.remaining_balance = self.payment.remaining_balance
            
            # Map Payment status to PaymentEventRecord status
            if self.payment.status == 'paid':
                self.status = 'completed'
            elif self.payment.status == 'partially_paid':
                self.status = 'partially_paid'
            elif self.payment.status == 'pending':
                self.status = 'pending'
```

### Existing Models (Reference)

**Payment Model** (Already exists):
```python
class Payment(models.Model):
    payment_event = models.ForeignKey(PaymentEvent, on_delete=models.PROTECT)
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    total_amount_due = models.DecimalField(max_digits=10, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    remaining_balance = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20)  # pending, partially_paid, paid
    notes = models.TextField(blank=True)
```

**PaymentTransaction Model** (Already exists):
```python
class PaymentTransaction(models.Model):
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2)
    payment_date = models.DateField()
    payment_method = models.CharField(max_length=50)
    reference_number = models.CharField(max_length=100, unique=True)
    remarks = models.TextField(max_length=500, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

## Error Handling

### Frontend Error Handling

**Validation Errors**:
- Display inline error messages below form fields
- Highlight invalid fields with red border
- Prevent form submission until all errors resolved
- Show summary of errors at top of modal

**API Errors**:
- Network errors: Show retry button with error message
- 400 Bad Request: Display validation errors from backend
- 401 Unauthorized: Redirect to login page
- 403 Forbidden: Show permission denied message
- 404 Not Found: Show record not found message
- 500 Server Error: Show generic error with support contact

**Export Errors**:
- Timeout: Show message to try smaller date range
- No data: Show message that no records match filter
- File generation failed: Show error with retry option

### Backend Error Handling

**Payment Update Errors**:
```python
# Invalid amount
if amount_paid <= 0:
    raise ValidationError("Amount must be positive")

# Exceeds total due (with tolerance)
if amount_paid > total_amount_due * 1.01:
    raise ValidationError("Amount exceeds total due")

# Invalid payment method
if payment_method not in VALID_METHODS:
    raise ValidationError("Invalid payment method")

# Duplicate reference number
if PaymentTransaction.objects.filter(reference_number=ref).exists():
    raise ValidationError("Reference number already exists")
```

**Bulk Update Errors**:
- Continue processing on individual failures
- Collect all errors and return in response
- Use database transactions for atomicity per record
- Log all failures for debugging

**Export Errors**:
- Handle missing data gracefully
- Provide fallback values for null fields
- Log generation errors
- Return appropriate HTTP status codes

## Testing Strategy

### Unit Tests

**Frontend Components**:
- UpdatePaymentModal: Form validation, amount calculations, status updates
- BulkUpdateModal: Selection handling, progress tracking
- ExportDropdown: Format selection, download triggering
- TransactionHistory: Data display, formatting

**Backend Services**:
- PaymentUpdateService: Transaction creation, balance calculations, status updates
- ExportService: PDF generation, CSV formatting, Excel creation
- Validation logic: Amount validation, status transitions, date validation

### Integration Tests

**Payment Update Flow**:
1. Create payment event with records
2. Update single record with payment
3. Verify Payment and PaymentTransaction created
4. Verify PaymentEventRecord status updated
5. Verify summary statistics updated

**Bulk Update Flow**:
1. Create payment event with multiple records
2. Select multiple records
3. Perform bulk update
4. Verify all records updated correctly
5. Verify transactions created for each
6. Verify summary reflects changes

**Export Flow**:
1. Create payment event with various statuses
2. Export as PDF, verify content and format
3. Export as CSV, verify data accuracy
4. Export as Excel, verify formatting
5. Test with status filters applied

### End-to-End Tests

**Complete Payment Workflow**:
1. Staff user logs in
2. Navigates to payment event detail page
3. Clicks "Update Payment" for a student
4. Enters payment details
5. Submits form
6. Verifies success notification
7. Verifies table updated
8. Verifies summary cards updated
9. Exports to PDF
10. Verifies download successful

**Bulk Payment Workflow**:
1. Staff user selects multiple students
2. Clicks "Bulk Update"
3. Enters common payment details
4. Submits bulk update
5. Verifies progress indicator
6. Verifies success summary
7. Verifies all records updated
8. Exports updated list

### Performance Tests

**Load Testing**:
- Test bulk update with 100+ records
- Test export with 1000+ records
- Measure response times
- Verify no memory leaks

**Stress Testing**:
- Concurrent payment updates
- Multiple simultaneous exports
- Database connection pooling
- Transaction deadlock handling

## Security Considerations

### Authentication & Authorization
- All endpoints require authentication
- Verify user has staff/admin permissions
- Check user can access specific payment event
- Audit log all payment updates

### Data Validation
- Sanitize all user inputs
- Validate amounts against reasonable limits
- Prevent SQL injection in filters
- Validate file upload sizes for imports

### Transaction Security
- Use database transactions for atomicity
- Implement optimistic locking for concurrent updates
- Validate payment amounts don't exceed due amounts
- Prevent duplicate transaction submissions

### Export Security
- Limit export file sizes
- Rate limit export requests
- Include watermarks on PDF exports
- Log all export activities

## Performance Optimization

### Frontend Optimization
- Lazy load transaction history
- Debounce amount input calculations
- Cache payment event data
- Optimize table rendering for large datasets
- Use virtual scrolling for 100+ records

### Backend Optimization
- Use select_related for payment queries
- Implement database indexes on status, payment_event
- Cache summary statistics (5-minute TTL)
- Use bulk_create for bulk updates
- Stream large exports instead of loading in memory

### Database Optimization
```sql
-- Indexes for performance
CREATE INDEX idx_payment_event_record_status ON payment_event_records(status);
CREATE INDEX idx_payment_event_record_payment_event ON payment_event_records(payment_event_id);
CREATE INDEX idx_payment_transaction_payment ON payment_transactions(payment_id);
CREATE INDEX idx_payment_transaction_date ON payment_transactions(payment_date);
```

## Deployment Considerations

### Database Migrations
1. Add `partially_paid` status to PaymentEventRecord
2. Add `amount_paid` and `remaining_balance` fields
3. Migrate existing data to new structure
4. Update indexes

### Feature Flags
- Enable export feature per environment
- Enable bulk update for admin users only
- Gradual rollout to user groups

### Monitoring
- Track payment update success/failure rates
- Monitor export generation times
- Alert on high error rates
- Log all payment modifications

### Rollback Plan
- Keep old status values during migration
- Maintain backward compatibility for 2 versions
- Document rollback procedures
- Test rollback in staging environment
