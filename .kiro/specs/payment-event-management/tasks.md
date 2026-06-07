# Implementation Plan

- [x] 1. Enhance backend data models and add partially_paid status support





  - Add `partially_paid` status to PaymentEventRecord model STATUS_CHOICES
  - Add `amount_paid` field to PaymentEventRecord model (DecimalField, default=0)
  - Add `remaining_balance` field to PaymentEventRecord model (DecimalField)
  - Add `calculate_remaining_balance()` method to PaymentEventRecord model
  - Add `update_from_payment()` method to sync status from Payment model
  - Create database migration for new fields and status
  - _Requirements: 1.1, 1.2, 2.1, 2.3_

- [x] 2. Create payment update API endpoint





  - [x] 2.1 Implement update-payment custom action in PaymentEventRecordViewSet


    - Add `@action(detail=True, methods=['post'])` decorator for update_payment
    - Accept payment_date, amount_paid, payment_method, reference_number, remarks in request body
    - Validate amount_paid is positive and doesn't exceed total due (with 1% tolerance)
    - Validate payment_method is in allowed choices
    - Create or get Payment record for student and payment event
    - Create PaymentTransaction record with provided details and current user
    - Update Payment.amount_paid by summing all transactions
    - Calculate Payment.remaining_balance and update status
    - Sync PaymentEventRecord from Payment using update_from_payment()
    - Return updated PaymentEventRecord with transaction details
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 4.1, 4.2, 4.3_

  - [x] 2.2 Add validation for payment updates


    - Validate payment record exists and is not cancelled
    - Validate payment_date is not more than 30 days in future
    - Validate payment_date is not more than 10 years in past
    - Check for duplicate reference_number if provided
    - Validate payment_method is in PAYMENT_METHOD_CHOICES
    - Return detailed error messages for each validation failure
    - _Requirements: 1.8, 4.2_

  - [ ]* 2.3 Write unit tests for payment update endpoint
    - Test successful payment update with valid data
    - Test partial payment creates partially_paid status
    - Test full payment creates completed status
    - Test validation errors for invalid amounts
    - Test validation errors for invalid dates
    - Test duplicate reference number rejection
    - Test transaction creation and payment calculation
    - _Requirements: 1.6, 1.7, 4.1_

- [x] 3. Implement bulk update API endpoint





  - [x] 3.1 Create bulk-update action in PaymentEventRecordViewSet


    - Add `@action(detail=False, methods=['post'])` decorator for bulk_update
    - Accept record_ids array and update_data object in request body
    - Validate all record_ids exist and belong to same payment event
    - Process each record in a loop with try-except for individual failures
    - For each record, call the same logic as single update
    - Track success and failure counts
    - Return summary with updated_count, failed_count, results array, and errors array
    - _Requirements: 5.4, 5.5, 5.6, 5.7, 5.8_

  - [x] 3.2 Add transaction handling for bulk updates


    - Wrap each individual record update in database transaction
    - Continue processing on individual failures (don't rollback all)
    - Collect detailed error information for failed updates
    - Log all bulk update operations with user and timestamp
    - _Requirements: 5.7, 5.8_

  - [ ]* 3.3 Write unit tests for bulk update endpoint
    - Test successful bulk update of multiple records
    - Test partial success with some failures
    - Test validation of record_ids
    - Test error handling and rollback
    - Test summary response format
    - _Requirements: 5.7, 5.8_

- [x] 4. Enhance summary endpoint to include partially_paid and financial totals





  - Modify PaymentEventViewSet.summary() action
  - Add `partially_paid_count` to summary response
  - Calculate `total_amount_due` by summing all record amounts
  - Calculate `total_amount_collected` by summing all amount_paid
  - Calculate `total_outstanding` as total_due minus total_collected
  - Calculate `collection_rate` as percentage of collected vs due
  - Update summary response to include all new fields
  - _Requirements: 2.4, 2.5_

- [x] 5. Create export service for PDF, CSV, and Excel generation




  - [x] 5.1 Install required Python libraries


    - Add reportlab to requirements.txt for PDF generation
    - Add openpyxl to requirements.txt for Excel generation
    - Run pip install to install new dependencies
    - _Requirements: 3.3, 3.4, 3.5_


  - [x] 5.2 Create ExportService class in backend/api/services.py

    - Create new services.py file if it doesn't exist
    - Implement generate_pdf(payment_event, records, user) method
    - Implement generate_csv(payment_event, records) method
    - Implement generate_excel(payment_event, records) method
    - Each method should accept filtered records and return file bytes
    - _Requirements: 3.3, 3.4, 3.5_

  - [x] 5.3 Implement PDF export with formatted layout

    - Create PDF with header containing event name, academic year, due date
    - Add summary section with total students and status breakdown
    - Add table with columns: Student ID, Name, Year Level, Amount Due, Amount Paid, Balance, Status
    - Format currency values with PHP symbol
    - Add footer with generation timestamp and user name
    - Use appropriate fonts and styling for professional appearance
    - _Requirements: 3.3, 3.9_


  - [x] 5.4 Implement CSV export with proper formatting


    - Create CSV with headers: Student ID, Full Name, Year Level, Amount Due, Amount Paid, Remaining Balance, Status, Due Date
    - Format decimal values to 2 decimal places
    - Format dates as YYYY-MM-DD
    - Escape special characters in text fields
    - Return CSV as UTF-8 encoded bytes
    - _Requirements: 3.4_


  - [x] 5.5 Implement Excel export with formatting


    - Create Excel workbook with formatted headers (bold, colored background)
    - Add columns matching CSV structure
    - Apply number formatting to currency columns
    - Apply date formatting to date columns
    - Color-code status cells (green=completed, yellow=partially_paid, orange=pending, red=failed)
    - Auto-size columns for readability
    - Return Excel file as bytes
    - _Requirements: 3.5_

  - [ ]* 5.6 Write unit tests for export service
    - Test PDF generation with sample data
    - Test CSV generation and verify format
    - Test Excel generation and verify formatting
    - Test with empty record set
    - Test with special characters in names
    - _Requirements: 3.3, 3.4, 3.5_

- [x] 6. Create export API endpoint





  - [x] 6.1 Add export action to PaymentEventViewSet


    - Add `@action(detail=True, methods=['get'])` decorator for export
    - Accept format query parameter (pdf, csv, excel)
    - Accept optional status query parameter for filtering
    - Query PaymentEventRecord with filters applied
    - Call appropriate ExportService method based on format
    - Set appropriate Content-Type header (application/pdf, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet)
    - Set Content-Disposition header with filename format: payment-event-{event_name}-{date}.{ext}
    - Return file as streaming response
    - _Requirements: 3.1, 3.2, 3.6, 3.7_

  - [x] 6.2 Add error handling for export endpoint

    - Validate format parameter is one of: pdf, csv, excel
    - Handle case where no records match filter
    - Handle file generation errors gracefully
    - Return appropriate HTTP status codes (400 for invalid format, 404 for no data, 500 for generation errors)
    - Log export activities with user, event, format, and timestamp
    - _Requirements: 3.8_

  - [ ]* 6.3 Write integration tests for export endpoint
    - Test PDF export returns valid PDF file
    - Test CSV export returns valid CSV data
    - Test Excel export returns valid Excel file
    - Test export with status filter applied
    - Test export respects current filter
    - Test error handling for invalid format
    - _Requirements: 3.3, 3.4, 3.5, 3.6_

- [x] 7. Create UpdatePaymentModal frontend component





  - [x] 7.1 Create UpdatePaymentModal.jsx component file


    - Create component in frontend/src/components/UpdatePaymentModal.jsx
    - Accept props: isOpen, onClose, onSuccess, record, paymentEvent
    - Set up state for formData, errors, isSubmitting, transactions
    - Implement modal layout with form fields
    - Add close button and backdrop click handling
    - _Requirements: 1.1_

  - [x] 7.2 Implement form fields and validation

    - Add amount paid input field (number, required, min=0)
    - Add payment date input field (date picker, default=today)
    - Add payment method dropdown (Cash, Check, Bank Transfer, Online Payment, Other)
    - Add reference number input field (text, optional)
    - Add remarks textarea field (optional)
    - Implement real-time validation for each field
    - Display inline error messages below invalid fields
    - _Requirements: 1.2, 1.3, 4.2, 4.3_

  - [x] 7.3 Add auto-calculation and status display

    - Calculate remaining balance as user types amount paid
    - Display remaining balance in real-time
    - Show status badge that updates based on amount (pending/partially_paid/completed)
    - Display current amount due prominently
    - Show student name and ID in modal header
    - _Requirements: 1.4, 1.5, 2.3_

  - [x] 7.4 Implement transaction history section

    - Add collapsible section to show existing transactions
    - Fetch transactions when modal opens if payment exists
    - Display each transaction with date, amount, method, user
    - Show running total of amount paid
    - Format currency and dates consistently
    - _Requirements: 4.5, 4.6, 4.7_

  - [x] 7.5 Implement form submission and error handling

    - Call paymentEventService.updatePaymentRecord() on submit
    - Show loading spinner during submission
    - Disable submit button while submitting
    - Handle success: close modal, call onSuccess callback, show toast notification
    - Handle validation errors: display errors inline
    - Handle API errors: show error toast with retry option
    - _Requirements: 1.6, 1.7, 1.8, 1.9_

- [x] 8. Create BulkUpdateModal frontend component






  - [x] 8.1 Create BulkUpdateModal.jsx component file

    - Create component in frontend/src/components/BulkUpdateModal.jsx
    - Accept props: isOpen, onClose, onSuccess, selectedRecords, paymentEvent
    - Set up state for formData, errors, isSubmitting, progress
    - Display count of selected records in modal header
    - Implement modal layout with form fields
    - _Requirements: 5.1, 5.2, 5.3_


  - [x] 8.2 Implement bulk update form fields




    - Add status dropdown (Pending, Partially Paid, Completed)
    - Add payment date field (date picker, default=today)
    - Add payment method dropdown
    - Add amount paid field (optional, for marking as paid)
    - Add checkbox for "Apply same amount to all"
    - Add remarks field for common notes
    - _Requirements: 5.5, 5.6_


  - [x] 8.3 Implement bulk update submission with progress tracking





    - Call paymentEventService.bulkUpdatePaymentRecords() on submit
    - Show progress bar during bulk operation
    - Display count of completed vs total records
    - Handle partial success: show summary of successful and failed updates
    - Display list of failed records with error messages
    - Provide retry button for failed updates
    - _Requirements: 5.7, 5.8_

- [x] 9. Create ExportDropdown frontend component





  - [x] 9.1 Create ExportDropdown.jsx component file


    - Create component in frontend/src/components/ExportDropdown.jsx
    - Accept props: paymentEventId, currentFilter, recordCount
    - Set up state for isOpen, isExporting, exportFormat
    - Implement dropdown button with icon
    - _Requirements: 3.1_

  - [x] 9.2 Implement export format options

    - Add dropdown menu with three options: Export as PDF, Export as CSV, Export as Excel
    - Add icons for each format option
    - Show record count in dropdown header
    - Indicate if filter is applied
    - _Requirements: 3.2_

  - [x] 9.3 Implement export functionality

    - Call paymentEventService.exportPaymentRecords() with selected format
    - Show loading spinner during export
    - Trigger file download when export completes
    - Show success toast notification
    - Handle errors: show error toast with retry option
    - Close dropdown after successful export
    - _Requirements: 3.7, 3.8_

- [x] 10. Create TransactionHistory frontend component





  - Create TransactionHistory.jsx component file
  - Accept props: transactions, totalAmountDue
  - Display list of transactions in chronological order
  - Show date, amount, payment method for each transaction
  - Display user who recorded each transaction
  - Show reference numbers and remarks if present
  - Calculate and display running total
  - Format currency values consistently
  - Handle empty state when no transactions exist
  - _Requirements: 4.5, 4.6, 4.7_

- [x] 11. Enhance paymentEventService with new API methods





  - [x] 11.1 Add updatePaymentRecord method

    - Add method to paymentEventService.js
    - Accept recordId and payment data (amount, date, method, reference, remarks)
    - POST to /api/payment-event-records/{id}/update-payment/
    - Return updated record with transaction details
    - _Requirements: 1.6_

  - [x] 11.2 Add bulkUpdatePaymentRecords method

    - Add method to paymentEventService.js
    - Accept array of record IDs and update data
    - POST to /api/payment-event-records/bulk-update/
    - Return summary with success/failure counts
    - _Requirements: 5.7_

  - [x] 11.3 Add exportPaymentRecords method

    - Add method to paymentEventService.js
    - Accept paymentEventId, format, and optional status filter
    - GET /api/payment-events/{id}/export/ with query params
    - Handle file download response
    - Trigger browser download with appropriate filename
    - _Requirements: 3.7_

  - [x] 11.4 Add fetchPaymentTransactions method


    - Add method to paymentEventService.js
    - Accept paymentId
    - GET /api/payments/{id}/transactions/
    - Return array of transactions
    - _Requirements: 4.5_

- [x] 12. Enhance PaymentEventDetail page with new features





  - [x] 12.1 Add "Update Payment" action buttons to student records table


    - Add new "Actions" column to the table
    - Add "Update Payment" button/icon for each row
    - Implement onClick handler to open UpdatePaymentModal
    - Pass record and paymentEvent data to modal
    - _Requirements: 1.1_

  - [x] 12.2 Add bulk selection functionality to table


    - Add checkbox column as first column in table
    - Add "Select All" checkbox in table header
    - Track selected records in component state
    - Show bulk actions toolbar when records are selected
    - Display count of selected records in toolbar
    - Add "Bulk Update" button in toolbar
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 12.3 Add Export button to page header


    - Add Export button next to Edit and Delete buttons
    - Use ExportDropdown component
    - Pass current status filter to export
    - Pass payment event ID and record count
    - _Requirements: 3.1_

  - [x] 12.4 Add partially_paid status support


    - Add "Partially Paid" option to status filter dropdown
    - Update getStatusBadgeClass() to handle partially_paid (orange/amber color)
    - Display amount_paid and remaining_balance columns for partially_paid records
    - Update status summary cards to include partially_paid count
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.6_

  - [x] 12.5 Add financial summary cards


    - Add new summary cards for Total Amount Due, Total Collected, Total Outstanding
    - Calculate collection rate percentage
    - Display values with currency formatting
    - Update cards when payments are updated
    - _Requirements: 2.5_

  - [x] 12.6 Implement real-time data refresh after updates


    - Refresh affected students table after successful payment update
    - Refresh status summary cards after update
    - Refresh financial totals after update
    - Maintain current status filter after refresh
    - Maintain scroll position after refresh
    - Show loading indicator during refresh
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 13. Add styling and responsive design for new components





  - Style UpdatePaymentModal with consistent design system
  - Style BulkUpdateModal with progress indicators
  - Style ExportDropdown with icons and hover effects
  - Style TransactionHistory with timeline layout
  - Ensure all modals are responsive on mobile devices
  - Add loading states and animations
  - Ensure accessibility (ARIA labels, keyboard navigation)
  - Test on different screen sizes
  - _Requirements: 1.1, 1.2, 3.1, 5.3_

- [x] 14. Update backend URL routing





  - Add URL pattern for update-payment action
  - Add URL pattern for bulk-update action
  - Add URL pattern for export action
  - Verify all endpoints are accessible
  - Update API documentation
  - _Requirements: 1.6, 3.7, 5.7_

- [ ] 15. Perform end-to-end testing
  - [ ] 15.1 Test single payment update workflow
    - Navigate to payment event detail page
    - Click "Update Payment" for a student
    - Enter payment details
    - Submit and verify success
    - Verify table updated
    - Verify summary cards updated
    - _Requirements: 1.1, 1.6, 6.1, 6.2_

  - [ ] 15.2 Test partial payment workflow
    - Update payment with amount less than total due
    - Verify status changes to partially_paid
    - Verify remaining balance calculated correctly
    - Add second payment to complete
    - Verify status changes to completed
    - _Requirements: 1.4, 1.5, 2.3_

  - [ ] 15.3 Test bulk update workflow
    - Select multiple students
    - Click "Bulk Update"
    - Enter common payment details
    - Submit and verify progress
    - Verify all records updated
    - Verify summary reflects changes
    - _Requirements: 5.3, 5.7, 5.8_

  - [ ] 15.4 Test export functionality
    - Export as PDF and verify content
    - Export as CSV and verify data
    - Export as Excel and verify formatting
    - Test with status filter applied
    - Verify filename format
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.7_

  - [ ] 15.5 Test transaction history
    - Update payment multiple times
    - View transaction history in modal
    - Verify all transactions displayed
    - Verify running total correct
    - _Requirements: 4.5, 4.6, 4.7_

  - [ ] 15.6 Test error handling
    - Test with invalid amounts
    - Test with invalid dates
    - Test with duplicate reference numbers
    - Test network errors
    - Verify error messages displayed
    - _Requirements: 1.8, 1.9, 3.8_
