# Payment Event Management API Documentation

This document provides comprehensive documentation for the Payment Event Management API endpoints.

## Table of Contents

1. [Authentication](#authentication)
2. [Payment Event Endpoints](#payment-event-endpoints)
3. [Payment Event Record Endpoints](#payment-event-record-endpoints)
4. [Error Handling](#error-handling)
5. [Examples](#examples)

---

## Authentication

All API endpoints require authentication using JWT (JSON Web Token).

### Headers Required

```
Authorization: Bearer <access_token>
Content-Type: application/json
```

### Authentication Endpoints

#### Login
```
POST /api/auth/login/
```

**Request Body:**
```json
{
  "username": "admin",
  "password": "password"
}
```

**Response:**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "first_name": "Admin",
    "last_name": "User"
  }
}
```

---

## Payment Event Endpoints

### 1. List Payment Events

```
GET /api/payment-events/
```

**Query Parameters:**
- `application_mode` (optional): Filter by application mode (all_students, by_year_level)
- `academic_year` (optional): Filter by academic year
- `search` (optional): Search by event name or description

**Response:**
```json
[
  {
    "id": 1,
    "event_name": "Tuition Fee - 1st Semester",
    "description": "Tuition fee for first semester",
    "amount": 10000.00,
    "due_date": "2024-12-31",
    "academic_year": "2024-2025",
    "application_mode": "all_students",
    "target_year_levels": [],
    "created_by": {
      "id": 1,
      "username": "admin"
    },
    "created_at": "2024-11-01T10:00:00Z"
  }
]
```

### 2. Get Payment Event Details

```
GET /api/payment-events/{id}/
```

**Response:** Same as list item above

### 3. Create Payment Event

```
POST /api/payment-events/
```

**Request Body:**
```json
{
  "event_name": "Tuition Fee - 1st Semester",
  "description": "Tuition fee for first semester",
  "amount": 10000.00,
  "due_date": "2024-12-31",
  "academic_year": "2024-2025",
  "application_mode": "all_students",
  "target_year_levels": []
}
```

### 4. Get Payment Event Records

```
GET /api/payment-events/{id}/records/
```

**Query Parameters:**
- `status` (optional): Filter by status (pending, partially_paid, completed, failed, cancelled)

**Response:**
```json
[
  {
    "id": 1,
    "payment_event": 1,
    "student": {
      "id": 1,
      "student_id": "2024-001",
      "full_name": "Juan Dela Cruz",
      "year_level": "1st Year"
    },
    "amount": 10000.00,
    "amount_paid": 5000.00,
    "remaining_balance": 5000.00,
    "status": "partially_paid",
    "due_date": "2024-12-31",
    "payment": 1,
    "created_at": "2024-11-01T10:00:00Z",
    "updated_at": "2024-11-28T14:30:00Z"
  }
]
```

### 5. Get Payment Event Summary

```
GET /api/payment-events/{id}/summary/
```

**Response:**
```json
{
  "total_affected_students": 45,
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

**Description:**
- `total_affected_students`: Total number of students in the payment event
- `pending_count`: Number of students who haven't paid
- `partially_paid_count`: Number of students who have made partial payments
- `completed_count`: Number of students who have fully paid
- `failed_count`: Number of failed payment records
- `cancelled_count`: Number of cancelled payment records
- `total_amount_due`: Sum of all payment amounts
- `total_amount_collected`: Sum of all amounts paid
- `total_outstanding`: Remaining balance (due - collected)
- `collection_rate`: Percentage of collected vs due (0-100)

### 6. Export Payment Event Records

```
GET /api/payment-events/{id}/export/
```

**Query Parameters:**
- `format` (required): Export format (pdf, csv, excel)
- `status` (optional): Filter by status (pending, partially_paid, completed, failed, cancelled)

**Response:** File download with appropriate content-type

**Content-Type by Format:**
- PDF: `application/pdf`
- CSV: `text/csv`
- Excel: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`

**Filename Format:**
```
payment-event-{event_name}-{date}.{extension}
```

**Example:**
```
payment-event-Tuition-Fee-1st-Semester-20241128.pdf
```

**Export Content:**

**PDF Format:**
- Header: Event name, academic year, due date
- Summary section: Total students, status breakdown, financial totals
- Table: Student ID, Name, Year Level, Amount Due, Amount Paid, Balance, Status
- Footer: Generation timestamp and user name

**CSV Format:**
```csv
Student ID,Full Name,Year Level,Amount Due,Amount Paid,Remaining Balance,Status,Due Date
2024-001,Juan Dela Cruz,1st Year,10000.00,5000.00,5000.00,partially_paid,2024-12-31
2024-002,Maria Santos,1st Year,10000.00,10000.00,0.00,completed,2024-12-31
```

**Excel Format:**
- Formatted headers (bold, colored background)
- Color-coded status cells:
  - Green: completed
  - Yellow: partially_paid
  - Orange: pending
  - Red: failed
- Auto-sized columns
- Number formatting for currency
- Date formatting

**Error Responses:**

400 Bad Request - Invalid format:
```json
{
  "detail": "Invalid format \"txt\". Must be one of: pdf, csv, excel"
}
```

404 Not Found - No records:
```json
{
  "detail": "No records found matching the specified filters."
}
```

500 Internal Server Error - Generation failed:
```json
{
  "detail": "Error generating export file: [error message]"
}
```

---

## Payment Event Record Endpoints

### 1. List Payment Event Records

```
GET /api/payment-event-records/
```

**Query Parameters:**
- `payment_event` (optional): Filter by payment event ID
- `student` (optional): Filter by student ID
- `status` (optional): Filter by status

### 2. Get Payment Event Record Details

```
GET /api/payment-event-records/{id}/
```

### 3. Update Payment Record

```
POST /api/payment-event-records/{id}/update_payment/
```

**Request Body:**
```json
{
  "amount_paid": 5000.00,
  "payment_date": "2024-11-28",
  "payment_method": "cash",
  "reference_number": "REF-2024-001",
  "remarks": "First installment payment"
}
```

**Field Descriptions:**
- `amount_paid` (required): Amount being paid (must be positive)
- `payment_date` (required): Date of payment (YYYY-MM-DD format)
- `payment_method` (required): Payment method (cash, bank_transfer, credit_card, debit_card, online_payment, check)
- `reference_number` (optional): Unique reference number for the transaction
- `remarks` (optional): Additional notes about the payment

**Response:**
```json
{
  "id": 1,
  "payment_event": 1,
  "student": {
    "id": 1,
    "student_id": "2024-001",
    "full_name": "Juan Dela Cruz",
    "year_level": "1st Year"
  },
  "amount": 10000.00,
  "amount_paid": 5000.00,
  "remaining_balance": 5000.00,
  "status": "partially_paid",
  "due_date": "2024-12-31",
  "payment": 1,
  "transaction": {
    "id": 234,
    "amount_paid": 5000.00,
    "payment_date": "2024-11-28",
    "payment_method": "cash",
    "reference_number": "REF-2024-001",
    "remarks": "First installment payment",
    "created_by": "admin",
    "created_at": "2024-11-28T10:30:00Z"
  },
  "created_at": "2024-11-01T10:00:00Z",
  "updated_at": "2024-11-28T10:30:00Z"
}
```

**Business Logic:**
1. Creates a `PaymentTransaction` record with the provided details
2. Updates or creates a `Payment` record for the student and payment event
3. Calculates `amount_paid` by summing all transactions
4. Calculates `remaining_balance` (amount_due - amount_paid)
5. Updates status based on amount_paid:
   - `pending`: amount_paid = 0
   - `partially_paid`: 0 < amount_paid < amount_due
   - `completed`: amount_paid >= amount_due
6. Syncs `PaymentEventRecord` status with `Payment` status

**Validation Rules:**
- Amount must be positive
- Amount cannot exceed total due (with 1% tolerance)
- Payment date cannot be more than 30 days in the future
- Payment date cannot be more than 10 years in the past
- Payment method must be valid
- Reference number must be unique (if provided)
- Record cannot be cancelled

**Error Responses:**

400 Bad Request - Validation errors:
```json
{
  "amount_paid": "Amount paid must be positive.",
  "payment_date": "Payment date cannot be more than 30 days in the future.",
  "payment_method": "Invalid payment method. Must be one of: cash, bank_transfer, credit_card, debit_card, online_payment, check.",
  "reference_number": "A transaction with this reference number already exists."
}
```

400 Bad Request - Cancelled record:
```json
{
  "detail": "Cannot update payment for cancelled record."
}
```

### 4. Bulk Update Payment Records

```
POST /api/payment-event-records/bulk_update/
```

**Request Body:**
```json
{
  "record_ids": [123, 124, 125],
  "update_data": {
    "amount_paid": 5000.00,
    "payment_date": "2024-11-28",
    "payment_method": "bank_transfer",
    "remarks": "Bulk payment processing"
  }
}
```

**Field Descriptions:**
- `record_ids` (required): Array of payment event record IDs to update
- `update_data` (required): Object containing payment details (same fields as single update)

**Response:**
```json
{
  "success": true,
  "updated_count": 3,
  "failed_count": 0,
  "total_count": 3,
  "results": [
    {
      "record_id": 123,
      "student_id": "2024-001",
      "student_name": "Juan Dela Cruz",
      "status": "success",
      "transaction_id": 234
    },
    {
      "record_id": 124,
      "student_id": "2024-002",
      "student_name": "Maria Santos",
      "status": "success",
      "transaction_id": 235
    },
    {
      "record_id": 125,
      "student_id": "2024-003",
      "student_name": "Pedro Reyes",
      "status": "success",
      "transaction_id": 236
    }
  ],
  "errors": []
}
```

**Partial Success Response (207 Multi-Status):**
```json
{
  "success": false,
  "updated_count": 2,
  "failed_count": 1,
  "total_count": 3,
  "results": [
    {
      "record_id": 123,
      "student_id": "2024-001",
      "student_name": "Juan Dela Cruz",
      "status": "success",
      "transaction_id": 234
    },
    {
      "record_id": 124,
      "student_id": "2024-002",
      "student_name": "Maria Santos",
      "status": "success",
      "transaction_id": 235
    },
    {
      "record_id": 125,
      "student_id": "2024-003",
      "student_name": "Pedro Reyes",
      "status": "failed",
      "error": "Amount paid (15000.00) exceeds total due (10000.00). Maximum allowed: 10100.00"
    }
  ],
  "errors": [
    {
      "record_id": 125,
      "student_id": "2024-003",
      "student_name": "Pedro Reyes",
      "status": "failed",
      "error": "Amount paid (15000.00) exceeds total due (10000.00). Maximum allowed: 10100.00"
    }
  ]
}
```

**Business Logic:**
1. Validates all record IDs exist
2. Validates all records belong to the same payment event
3. Processes each record individually in a database transaction
4. Continues processing on individual failures (doesn't rollback all)
5. Generates unique reference numbers if prefix provided (format: `{prefix}-{record_id}`)
6. Tracks success and failure counts
7. Returns detailed results for each record

**Validation Rules:**
- Same validation rules as single update
- All record IDs must exist
- All records must belong to the same payment event
- Reference numbers are auto-generated with record ID suffix to ensure uniqueness

**Error Responses:**

400 Bad Request - Invalid record_ids:
```json
{
  "detail": "record_ids must be a non-empty array."
}
```

400 Bad Request - Missing records:
```json
{
  "detail": "Some record IDs do not exist: [999, 1000]",
  "missing_ids": [999, 1000]
}
```

400 Bad Request - Different payment events:
```json
{
  "detail": "All records must belong to the same payment event."
}
```

---

## Error Handling

### HTTP Status Codes

- `200 OK`: Request successful
- `201 Created`: Resource created successfully
- `207 Multi-Status`: Bulk operation with partial success
- `400 Bad Request`: Invalid request data or validation errors
- `401 Unauthorized`: Authentication required or invalid token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

### Error Response Format

```json
{
  "detail": "Error message describing what went wrong"
}
```

### Validation Error Format

```json
{
  "field_name": "Error message for this field",
  "another_field": "Error message for another field"
}
```

---

## Examples

### Example 1: Update Single Payment

**Request:**
```bash
curl -X POST http://localhost:8000/api/payment-event-records/123/update_payment/ \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc..." \
  -H "Content-Type: application/json" \
  -d '{
    "amount_paid": 5000.00,
    "payment_date": "2024-11-28",
    "payment_method": "cash",
    "reference_number": "REF-2024-001",
    "remarks": "First installment"
  }'
```

### Example 2: Bulk Update Payments

**Request:**
```bash
curl -X POST http://localhost:8000/api/payment-event-records/bulk_update/ \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc..." \
  -H "Content-Type: application/json" \
  -d '{
    "record_ids": [123, 124, 125],
    "update_data": {
      "amount_paid": 10000.00,
      "payment_date": "2024-11-28",
      "payment_method": "bank_transfer",
      "remarks": "Bulk payment"
    }
  }'
```

### Example 3: Export to PDF

**Request:**
```bash
curl -X GET "http://localhost:8000/api/payment-events/1/export/?format=pdf" \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc..." \
  -o payment-report.pdf
```

### Example 4: Export to CSV with Filter

**Request:**
```bash
curl -X GET "http://localhost:8000/api/payment-events/1/export/?format=csv&status=partially_paid" \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc..." \
  -o payment-report.csv
```

### Example 5: Get Payment Event Summary

**Request:**
```bash
curl -X GET http://localhost:8000/api/payment-events/1/summary/ \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc..."
```

---

## Notes

### URL Routing

Django REST Framework's `DefaultRouter` automatically generates URLs for custom actions decorated with `@action`. The URL patterns follow these conventions:

- **Detail actions** (detail=True): `/api/{resource}/{id}/{action_name}/`
- **List actions** (detail=False): `/api/{resource}/{action_name}/`

### Payment Method Choices

Valid payment methods:
- `cash`: Cash payment
- `bank_transfer`: Bank transfer
- `credit_card`: Credit card
- `debit_card`: Debit card
- `online_payment`: Online payment (e.g., GCash, PayMaya)
- `check`: Check payment

### Status Values

Valid payment record statuses:
- `pending`: No payment made yet
- `partially_paid`: Partial payment made (0 < amount_paid < amount_due)
- `completed`: Full payment made (amount_paid >= amount_due)
- `failed`: Payment failed
- `cancelled`: Payment cancelled

### Date Formats

All dates use ISO 8601 format: `YYYY-MM-DD`

Example: `2024-11-28`

### Decimal Precision

All monetary amounts use 2 decimal places.

Example: `10000.00`

---

## Support

For issues or questions, please contact the development team or refer to the main project README.
