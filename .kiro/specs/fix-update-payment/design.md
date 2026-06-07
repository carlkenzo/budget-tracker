# Design Document

## Overview

This design document outlines the diagnostic and fix strategy for the non-functional Update Payment feature. The approach focuses on systematic troubleshooting to identify the root cause, followed by targeted fixes to restore functionality.

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                         │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  PaymentEventDetail.jsx                                │ │
│  │  - Renders "Update Payment" buttons                    │ │
│  │  - Handles button click events                         │ │
│  │  - Opens UpdatePaymentModal                            │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                  │
│                           ▼                                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  UpdatePaymentModal.jsx                                │ │
│  │  - Displays payment form                               │ │
│  │  - Validates user input                                │ │
│  │  - Submits payment data                                │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                  │
│                           ▼                                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  paymentEventService.js                                │ │
│  │  - updatePaymentRecord(recordId, data)                 │ │
│  │  - Makes POST request to API                           │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                           │
                           │ HTTP POST
                           │ /api/payment-event-records/{id}/update-payment/
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   Backend (Django REST)                      │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  api/views.py                                          │ │
│  │  PaymentEventRecordViewSet.update_payment()            │ │
│  │  - Validates payment data                              │ │
│  │  - Creates PaymentTransaction                          │ │
│  │  - Updates Payment and PaymentEventRecord              │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                  │
│                           ▼                                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Database (SQLite/PostgreSQL)                          │ │
│  │  - PaymentEventRecord                                  │ │
│  │  - Payment                                             │ │
│  │  - PaymentTransaction                                  │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### Diagnostic Tools

#### 1. Backend Server Status Check
- **Purpose**: Verify Django development server is running
- **Method**: Check if process is listening on port 5173 (backend) or 8000
- **Output**: Server status (running/not running)

#### 2. API Endpoint Verification
- **Purpose**: Verify the update-payment endpoint exists and is accessible
- **Method**: Use Django's URL resolver or make a test API call
- **Output**: Endpoint availability and URL pattern

#### 3. Browser Console Inspection
- **Purpose**: Check for JavaScript errors or network failures
- **Method**: Review browser DevTools console and network tab
- **Output**: Error messages, failed requests, response codes

#### 4. Network Request Logging
- **Purpose**: Trace the API request from frontend to backend
- **Method**: Add console.log statements in service layer
- **Output**: Request payload, headers, response data

### Fix Strategies

#### Strategy 1: Backend Server Not Running
**Symptoms:**
- Network error: "Failed to fetch"
- ERR_CONNECTION_REFUSED
- API calls timeout

**Fix:**
1. Start Django development server: `python manage.py runserver`
2. Verify server is listening on correct port
3. Check for port conflicts

#### Strategy 2: CORS Configuration Issue
**Symptoms:**
- CORS policy error in browser console
- Preflight request fails
- 403 Forbidden on OPTIONS request

**Fix:**
1. Verify CORS_ALLOWED_ORIGINS in Django settings
2. Ensure frontend origin (http://localhost:5173) is allowed
3. Check CORS middleware is installed and configured

#### Strategy 3: Authentication/Authorization Issue
**Symptoms:**
- 401 Unauthorized response
- 403 Forbidden response
- "Authentication credentials were not provided"

**Fix:**
1. Verify user is logged in
2. Check authentication token is included in request headers
3. Verify user has permission to update payment records

#### Strategy 4: API Endpoint Not Found
**Symptoms:**
- 404 Not Found response
- "No route matches" error
- URL pattern mismatch

**Fix:**
1. Verify URL pattern in Django urls.py
2. Check ViewSet action decorator is correct
3. Verify router registration

#### Strategy 5: Frontend State Management Issue
**Symptoms:**
- Modal doesn't open
- Button click has no effect
- State not updating

**Fix:**
1. Verify event handlers are properly bound
2. Check state variables are initialized correctly
3. Ensure modal visibility state is managed properly

#### Strategy 6: Validation Error
**Symptoms:**
- 400 Bad Request response
- Validation error messages in response
- Form submission fails

**Fix:**
1. Review validation error messages
2. Verify request payload matches expected format
3. Check field types and constraints

## Data Models

### Request Payload (Frontend → Backend)

```javascript
{
  amount_paid: number,        // Decimal, positive, <= remaining balance
  payment_date: string,       // YYYY-MM-DD format
  payment_method: string,     // 'cash', 'check', 'bank_transfer', etc.
  reference_number: string,   // Optional, unique
  remarks: string            // Optional, max 500 chars
}
```

### Response Payload (Backend → Frontend)

```javascript
{
  id: number,
  payment_event: number,
  student: number,
  student_data: {
    student_id: string,
    full_name: string,
    year_level: string
  },
  amount: string,
  amount_paid: string,
  remaining_balance: string,
  status: string,
  due_date: string,
  payment: number,
  transaction: {
    id: number,
    amount_paid: string,
    payment_date: string,
    payment_method: string,
    reference_number: string,
    remarks: string,
    created_by_name: string,
    created_at: string
  }
}
```

## Error Handling

### Frontend Error Handling

1. **Network Errors**
   - Catch fetch/axios errors
   - Display user-friendly message: "Unable to connect to server"
   - Log technical details to console

2. **Validation Errors (400)**
   - Extract field-specific errors from response
   - Display inline error messages next to form fields
   - Highlight invalid fields

3. **Server Errors (500)**
   - Display general error message
   - Log error details to console
   - Provide "Try Again" option

4. **Authentication Errors (401/403)**
   - Redirect to login page
   - Display "Session expired" message
   - Preserve form data if possible

### Backend Error Handling

1. **Validation Errors**
   - Return 400 Bad Request
   - Include field-specific error messages
   - Use consistent error format

2. **Database Errors**
   - Wrap in try-catch block
   - Return 500 Internal Server Error
   - Log error details to server logs

3. **Business Logic Errors**
   - Return 400 Bad Request with descriptive message
   - Example: "Cannot update cancelled payment"

## Testing Strategy

### Diagnostic Tests

1. **Backend Server Test**
   ```bash
   # Check if server is running
   curl http://localhost:8000/api/
   ```

2. **Endpoint Availability Test**
   ```bash
   # Test update-payment endpoint
   curl -X POST http://localhost:8000/api/payment-event-records/1/update-payment/ \
     -H "Content-Type: application/json" \
     -d '{"amount_paid": 100, "payment_date": "2024-11-28", "payment_method": "cash"}'
   ```

3. **Frontend Console Test**
   - Open browser DevTools
   - Navigate to Payment Event Detail page
   - Click "Update Payment" button
   - Check Console tab for errors
   - Check Network tab for failed requests

4. **Integration Test**
   - Create test payment event
   - Create test student record
   - Click "Update Payment"
   - Fill in payment details
   - Submit form
   - Verify success message
   - Verify record updated in table

### Manual Testing Checklist

- [ ] Backend server starts without errors
- [ ] Frontend application loads successfully
- [ ] Payment Event Detail page displays correctly
- [ ] "Update Payment" button is visible and clickable
- [ ] Update Payment Modal opens when button is clicked
- [ ] Modal displays correct student and payment information
- [ ] Form fields are editable
- [ ] Form validation works correctly
- [ ] Submit button triggers API request
- [ ] API request includes authentication token
- [ ] Backend receives and processes request
- [ ] Success response updates UI
- [ ] Error responses display appropriate messages
- [ ] Modal closes after successful submission
- [ ] Payment records table refreshes with new data

## Implementation Approach

### Phase 1: Diagnosis (Priority: High)

1. **Check Backend Server Status**
   - Verify Django server is running
   - Check server logs for errors
   - Test API health endpoint

2. **Inspect Browser Console**
   - Look for JavaScript errors
   - Check network requests
   - Verify API responses

3. **Test API Endpoint Directly**
   - Use curl or Postman
   - Verify endpoint exists
   - Check authentication requirements

### Phase 2: Fix Implementation (Priority: High)

Based on diagnosis results, implement appropriate fix:

1. **If server not running**: Start server
2. **If CORS issue**: Update Django CORS settings
3. **If authentication issue**: Fix token handling
4. **If endpoint missing**: Verify URL configuration
5. **If frontend issue**: Fix event handlers or state management
6. **If validation issue**: Adjust validation rules or request format

### Phase 3: Verification (Priority: High)

1. **Test End-to-End Flow**
   - Click Update Payment button
   - Fill in payment details
   - Submit form
   - Verify success

2. **Test Error Scenarios**
   - Invalid amount
   - Missing required fields
   - Duplicate reference number
   - Server error simulation

3. **Regression Testing**
   - Verify other payment features still work
   - Check bulk update functionality
   - Test export functionality

## Design Decisions

### Decision 1: Systematic Diagnostic Approach
**Rationale**: Without knowing the exact cause, we need a methodical approach to identify the issue. Starting with the most common problems (server not running, network issues) and progressing to more complex issues (authentication, validation) ensures efficient troubleshooting.

### Decision 2: Preserve Existing Code Structure
**Rationale**: The code review shows the implementation is correct. The issue is likely environmental or configuration-related rather than a code bug. Preserving the existing structure minimizes risk of introducing new bugs.

### Decision 3: Add Diagnostic Logging
**Rationale**: Adding temporary logging statements helps trace the request flow and identify where the failure occurs. This is less invasive than modifying core logic and can be removed after the issue is resolved.

### Decision 4: Test with Minimal Data
**Rationale**: Using simple test cases (single payment, basic validation) makes it easier to isolate the problem and verify the fix works before testing complex scenarios.

### Decision 5: Document the Fix
**Rationale**: Once the issue is identified and fixed, documenting the root cause and solution helps prevent similar issues in the future and provides a reference for troubleshooting.
