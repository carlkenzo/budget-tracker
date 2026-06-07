# Implementation Plan

- [x] 1. Create backend API endpoint for dashboard export




  - [ ] 1.1 Add DashboardExportView to views.py with CSV generation logic
    - Query PaymentEventRecords with student and payment_event joins
    - Generate CSV with headers and data rows

    - Add summary totals row
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 5.1, 5.3, 5.4, 6.1, 6.2, 6.3_




  - [x] 1.2 Add URL route for the export endpoint





    - Register /api/dashboard/export-summary/ endpoint
    - _Requirements: 5.1, 5.2_

- [ ] 2. Create frontend dashboard service
  - [ ] 2.1 Create dashboardService.js with exportPaymentSummary function
    - Configure API call with blob responseType
    - _Requirements: 5.1_

- [ ] 3. Update Dashboard component with export functionality
  - [ ] 3.1 Add export button and handler to Dashboard.jsx
    - Add isExporting state
    - Add export button with loading spinner
    - Implement file download logic
    - Add success/error toast notifications
    - _Requirements: 1.1, 1.2, 1.3, 3.4, 4.1, 4.2, 4.3, 4.4_
