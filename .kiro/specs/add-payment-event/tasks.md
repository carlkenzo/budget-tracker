# Implementation Plan

- [x] 1. Create database models for PaymentEvent and PaymentEventRecord





  - Add PaymentEvent model with fields: event_name, amount, description, academic_year, application_mode, target_year_levels, due_date, created_by, timestamps
  - Add PaymentEventRecord model with fields: payment_event, student, amount, due_date, status, payment, notes, timestamps
  - Define model choices for application_mode and record status
  - Set up foreign key relationships to User, Student, and Payment models
  - Add database indexes for performance optimization (academic_year, application_mode, status, due_date)
  - Add Meta class with db_table, ordering, and composite indexes
  - Implement __str__ methods for both models
  - _Requirements: 1.1, 1.5, 2.3, 3.3, 8.1, 8.2, 8.3_

- [x] 2. Create and apply database migrations





  - Generate Django migrations for the new models
  - Apply migrations to create database tables
  - Verify migration success and table structure
  - _Requirements: 1.1, 8.1_

- [x] 3. Implement PaymentEvent serializers






- [x] 3.1 Create PaymentEventSerializer for basic CRUD operations

  - Implement validation for event_name (minimum 3 characters, non-empty)
  - Implement validation for amount (positive, max 9999999.99)
  - Implement validation for academic_year format (YYYY-YYYY with consecutive years)
  - Add validation for duplicate event_name per academic_year
  - Include read-only fields: id, created_at, updated_at, created_by
  - Add computed field for affected_students_count using SerializerMethodField
  - _Requirements: 1.2, 1.3, 1.4, 4.4_


- [x] 3.2 Create PaymentEventCreateSerializer for event creation





  - Extend PaymentEventSerializer
  - Add write-only fields: target_students (list of IDs) and target_year_levels (list of year levels)
  - Implement validation to ensure exactly one targeting method is provided
  - Validate that at least one student or year level is selected
  - Implement create() method to handle bulk PaymentEventRecord creation
  - Query students by IDs or year_levels based on application_mode
  - Use transaction.atomic() for bulk record creation
  - _Requirements: 2.2, 2.3, 2.4, 3.2, 3.3, 3.4, 3.5, 8.1_


- [x] 3.3 Create PaymentEventUpdateSerializer for event updates





  - Extend PaymentEventSerializer
  - Make application_mode and target fields read-only
  - Implement update() method to check for completed payment records
  - Add warning message to response if completed records exist
  - Validate that restricted fields are not being modified
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 4. Implement PaymentEventRecord serializers






- [x] 4.1 Create PaymentEventRecordSerializer

  - Include nested student data (student_id, full_name, year_level) as read-only
  - Include nested payment event data (event_name, amount) as read-only
  - Add validation for status field transitions
  - Implement validation to ensure amount matches parent event amount
  - Include all fields: id, payment_event, student, amount, due_date, status, payment, notes, timestamps
  - _Requirements: 5.2, 5.5, 8.2, 8.3, 8.4_


- [x] 4.2 Create PaymentEventRecordUpdateSerializer

  - Restrict updatable fields to status, payment, and notes
  - Implement validation for valid status transitions (pending→completed/failed, failed→pending)
  - Add validation to require payment link when status is set to completed
  - _Requirements: 8.4_

- [x] 5. Implement PaymentEventViewSet




- [x] 5.1 Create PaymentEventViewSet with standard CRUD endpoints

  - Set up ModelViewSet with PaymentEvent queryset
  - Configure authentication (IsAuthenticated permission)
  - Set up filtering by application_mode and academic_year using DjangoFilterBackend
  - Implement search functionality for event_name and description
  - Configure ordering by created_at, due_date, and amount
  - Set default ordering to -created_at
  - Use select_related for created_by to optimize queries
  - _Requirements: 1.1, 4.1, 4.2, 4.3, 4.5_


- [x] 5.2 Add custom action for retrieving event records
  - Implement @action(detail=True, methods=['get']) for /payment-events/{id}/records/
  - Return all PaymentEventRecord instances for the specific event
  - Include filtering by status
  - Use select_related for student to optimize queries
  - _Requirements: 5.2, 5.4_


- [x] 5.3 Add custom action for event summary statistics
  - Implement @action(detail=True, methods=['get']) for /payment-events/{id}/summary/
  - Calculate counts for pending, completed, failed, and cancelled statuses
  - Return summary object with status counts and total affected students
  - _Requirements: 5.3_


- [x] 5.4 Implement custom destroy method with validation
  - Override destroy() method to check for completed payment records
  - Query associated records and check if any have status='completed'
  - If completed records exist, return 400 error with count of completed payments
  - If all records are pending/failed/cancelled, allow deletion (cascade handled by model)
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_


- [x] 5.5 Implement custom update method with warnings

  - Override update() method to detect completed payment records
  - If completed records exist, add warning message to response
  - Prevent modification of application_mode and target_year_levels fields
  - _Requirements: 6.2, 6.5_

- [x] 6. Implement PaymentEventRecordViewSet





- [x] 6.1 Create PaymentEventRecordViewSet with list and retrieve endpoints


  - Set up ModelViewSet with PaymentEventRecord queryset
  - Configure authentication (IsAuthenticated permission)
  - Set up filtering by payment_event, student, and status
  - Implement search functionality for student name and student ID
  - Configure ordering by due_date and created_at
  - Use select_related for student and payment_event to optimize queries
  - _Requirements: 5.2, 5.5, 8.3_

- [x] 6.2 Add custom action for marking record as paid

  - Implement @action(detail=True, methods=['post']) for /payment-event-records/{id}/mark-paid/
  - Accept optional payment_id in request body
  - Validate status transition (must be pending or failed)
  - Update status to completed and link to Payment if provided
  - Return updated record
  - _Requirements: 8.4_

- [x] 7. Register API endpoints in URL configuration





  - Add PaymentEventViewSet to router in backend/budget_tracker/urls.py
  - Add PaymentEventRecordViewSet to router
  - Verify URL patterns are correctly registered
  - _Requirements: All API endpoints_

- [x] 8. Create frontend API service for payment events





  - Create frontend/src/services/paymentEventService.js
  - Implement fetchPaymentEvents() with filtering and search parameters
  - Implement createPaymentEvent() for POST requests
  - Implement updatePaymentEvent() for PUT/PATCH requests
  - Implement deletePaymentEvent() for DELETE requests
  - Implement fetchPaymentEventDetails() for single event retrieval
  - Implement fetchPaymentEventRecords() for event records
  - Implement fetchPaymentEventSummary() for status summary
  - Add error handling and response transformation
  - _Requirements: 1.1, 4.1, 5.1, 6.1, 7.2_

- [x] 9. Create PaymentEventForm component





- [x] 9.1 Build form structure and state management


  - Create frontend/src/components/PaymentEventForm.jsx
  - Set up form state for event_name, amount, description, academic_year, due_date, application_mode
  - Add state for target_students and target_year_levels
  - Implement controlled inputs for all form fields
  - Add form validation state and error messages
  - _Requirements: 1.1, 2.1, 3.1_

- [x] 9.2 Implement application mode selection


  - Add radio button group for application_mode (students vs year_levels)
  - Implement conditional rendering based on selected mode
  - Clear target data when switching modes
  - _Requirements: 2.1, 3.1_

- [x] 9.3 Implement student selection interface


  - Create multi-select dropdown component for students
  - Fetch and display all students with student_id, full_name, and year_level
  - Implement search/filter functionality within dropdown
  - Display selected students count
  - Show validation error if no students selected
  - _Requirements: 2.1, 2.2, 2.4, 2.5_

- [x] 9.4 Implement year level selection interface


  - Create checkbox group for year levels (1st Year, 2nd Year, 3rd Year, 4th Year)
  - Allow multiple year level selection
  - Display selected year levels count
  - Show validation error if no year levels selected
  - _Requirements: 3.1, 3.2, 3.4_

- [x] 9.5 Implement form submission and validation


  - Add form submit handler that calls createPaymentEvent API
  - Implement client-side validation for all required fields
  - Display inline validation errors
  - Show loading state during submission
  - Handle API errors and display error messages
  - Navigate to payment events list on success
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.3, 2.4, 3.3, 3.4_

- [x] 10. Create PaymentEventList component




- [x] 10.1 Build table structure and data fetching


  - Create frontend/src/components/PaymentEventList.jsx
  - Fetch payment events on component mount
  - Display table with columns: Event Name, Amount, Application Mode, Affected Students, Due Date, Created Date
  - Implement loading state and error handling
  - Add empty state message when no events exist
  - _Requirements: 4.1, 4.4_

- [x] 10.2 Implement filtering and search


  - Add filter dropdown for application_mode
  - Add filter dropdown for academic_year
  - Add search input for event_name and description
  - Update API call when filters or search change
  - Display active filters with clear buttons
  - _Requirements: 4.2, 4.3_

- [x] 10.3 Add action buttons and navigation


  - Add "Create New Event" button that navigates to form
  - Add "View Details" button for each row
  - Add "Edit" button for each row
  - Add "Delete" button for each row with confirmation dialog
  - Implement delete confirmation dialog showing affected students count
  - Handle delete API call and refresh list on success
  - Display error message if deletion fails due to completed payments
  - _Requirements: 4.1, 7.1, 7.2, 7.3, 7.5_

- [x] 11. Create PaymentEventDetail component







- [x] 11.1 Build detail view structure

  - Create frontend/src/components/PaymentEventDetail.jsx
  - Fetch payment event details and summary on component mount
  - Display event information: name, amount, description, academic_year, application_mode, due_date
  - Show target year levels if application_mode is year_levels
  - Display created_by and timestamps
  - _Requirements: 5.1_



- [x] 11.2 Implement status summary display

  - Fetch and display status summary (pending, completed, failed, cancelled counts)
  - Show total affected students count
  - Display summary as cards or statistics panel
  - _Requirements: 5.3_





- [x] 11.3 Implement affected students list

  - Fetch and display all payment event records for the event
  - Show table with columns: Student ID, Full Name, Year Level, Amount, Due Date, Status
  - Add filter dropdown for status
  - Update records list when status filter changes
  - Implement pagination if needed
  - _Requirements: 5.2, 5.4, 5.5_




- [x] 11.4 Add action buttons

  - Add "Edit Event" button that navigates to edit form
  - Add "Delete Event" button with confirmation
  - Add "Back to List" button
  - Implement edit navigation with event data
  - _Requirements: 6.1, 7.1_

- [x] 12. Create PaymentEventEditForm component





  - Create frontend/src/components/PaymentEventEditForm.jsx or reuse PaymentEventForm
  - Pre-populate form with existing event data
  - Make application_mode and target fields read-only/disabled
  - Implement update API call instead of create
  - Display warning message if event has completed payments
  - Show success message and navigate back on successful update
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 13. Add payment events navigation to main app





  - Add "Payment Events" menu item to navigation sidebar/header
  - Create route for /payment-events in React Router
  - Create route for /payment-events/new
  - Create route for /payment-events/:id
  - Create route for /payment-events/:id/edit
  - Wire up all routes to corresponding components
  - _Requirements: All frontend requirements_

- [x] 14. Implement error handling and user feedback





  - Add toast notification system for success/error messages
  - Display validation errors inline on forms
  - Show confirmation dialogs for destructive actions
  - Implement loading states for all async operations
  - Add retry mechanism for failed API calls
  - Display user-friendly error messages for all error scenarios
  - _Requirements: 1.4, 2.4, 3.4, 7.1, 7.3, 7.5_

- [x] 15. Add styling and responsive design





  - Apply consistent styling to all payment event components
  - Ensure forms are responsive and mobile-friendly
  - Style tables with proper spacing and alignment
  - Add hover effects and visual feedback for interactive elements
  - Ensure accessibility (ARIA labels, keyboard navigation)
  - Match existing application design system
  - _Requirements: All UI requirements_
