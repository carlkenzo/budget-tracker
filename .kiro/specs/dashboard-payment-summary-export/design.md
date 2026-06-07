# Design Document: Dashboard Payment Summary Export

## Overview

This feature adds a CSV export capability to the Dashboard page, allowing administrators to download a comprehensive summary report of all students' payment events. The implementation follows the existing export pattern used in `ExportDropdown.jsx` and `paymentEventService.js`, extending it to provide a system-wide payment summary.

## Architecture

The feature follows the existing frontend-backend architecture:

```mermaid
sequenceDiagram
    participant User
    participant Dashboard
    participant DashboardService
    participant API
    participant Database

    User->>Dashboard: Click "Export Summary"
    Dashboard->>Dashboard: Show loading state
    Dashboard->>DashboardService: exportPaymentSummary()
    DashboardService->>API: GET /api/dashboard/export-summary/
    API->>Database: Query PaymentEventRecords with joins
    Database-->>API: Return aggregated data
    API-->>DashboardService: CSV blob response
    DashboardService-->>Dashboard: Return blob
    Dashboard->>User: Trigger file download
    Dashboard->>Dashboard: Show success toast
```

## Components and Interfaces


### Frontend Components

#### 1. Dashboard.jsx (Modified)

Add export functionality to the existing Dashboard component:

```jsx
// New state for export
const [isExporting, setIsExporting] = useState(false);

// Export handler function
const handleExportSummary = async () => {
  setIsExporting(true);
  try {
    const blob = await dashboardService.exportPaymentSummary();
    // Trigger download
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const timestamp = new Date().toISOString().split('T')[0];
    link.download = `payment-summary-report-${timestamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    showSuccess('Payment summary exported successfully');
  } catch (err) {
    showError(formatErrorMessage(err));
  } finally {
    setIsExporting(false);
  }
};
```

#### 2. dashboardService.js (New)

New service file for dashboard-specific API calls:

```javascript
import api from './api';

const dashboardService = {
  exportPaymentSummary: async () => {
    const response = await api.get('/dashboard/export-summary/', {
      responseType: 'blob'
    });
    return response.data;
  }
};

export default dashboardService;
```

### Backend Components

#### 1. DashboardExportView (New View)

Location: `backend/api/views.py`

```python
class DashboardExportView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Export all payment event records as CSV summary."""
        records = PaymentEventRecord.objects.select_related(
            'student', 'payment_event'
        ).order_by('student__full_name', 'payment_event__event_name')
        
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = (
            f'attachment; filename="payment-summary-report-{date.today()}.csv"'
        )
        
        writer = csv.writer(response)
        # Write headers and data...
        return response
```

#### 2. URL Configuration

Location: `backend/api/urls.py`

```python
path('dashboard/export-summary/', DashboardExportView.as_view(), name='dashboard-export-summary'),
```

## Data Models

No new models required. The feature uses existing models:

- **PaymentEventRecord**: Primary data source containing payment obligations
- **Student**: Joined for student details (student_id, full_name, year_level, program)
- **PaymentEvent**: Joined for event details (event_name, academic_year)

### CSV Output Schema

| Column | Source | Format |
|--------|--------|--------|
| Student ID | Student.student_id | String |
| Student Name | Student.full_name | String |
| Year Level | Student.year_level | String |
| Program | Student.program | String |
| Payment Event | PaymentEvent.event_name | String |
| Academic Year | PaymentEvent.academic_year | String (YYYY-YYYY) |
| Amount Due | PaymentEventRecord.amount | Decimal (2 places) |
| Amount Paid | PaymentEventRecord.amount_paid | Decimal (2 places) |
| Remaining Balance | PaymentEventRecord.remaining_balance | Decimal (2 places) |
| Status | PaymentEventRecord.status | String |
| Due Date | PaymentEventRecord.due_date | Date (YYYY-MM-DD) |

## Error Handling

### Frontend Errors

| Error Type | Handling |
|------------|----------|
| Network Error | Display toast: "Network error. Please check your connection." |
| 401 Unauthorized | Redirect to login page |
| 500 Server Error | Display toast: "Server error. Please try again later." |
| Empty Response | Display toast: "No payment records found to export." |

### Backend Errors

| Error Type | Response |
|------------|----------|
| Unauthenticated | 401 with error message |
| Database Error | 500 with generic error message (log details) |
| No Records | 200 with CSV containing only headers |

## Testing Strategy

### Unit Tests

1. **Backend View Tests**
   - Test CSV generation with sample data
   - Test empty database returns headers only
   - Test authentication requirement
   - Test correct Content-Type and Content-Disposition headers

2. **Frontend Service Tests**
   - Test API call configuration (responseType: 'blob')
   - Test error handling

### Integration Tests

1. Test full export flow from button click to file download
2. Test export with various data states (empty, single record, many records)
3. Test summary row calculations

### Manual Testing

1. Verify CSV opens correctly in Excel/Google Sheets
2. Verify all columns are properly formatted
3. Verify summary totals are accurate
