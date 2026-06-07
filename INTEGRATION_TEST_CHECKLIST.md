# Budget Tracker - Integration Test Checklist

This document provides a comprehensive checklist for manually testing all features of the Budget Tracker application. Follow these steps to verify that all requirements are met.

## Prerequisites

Before starting the tests, ensure:
- [ ] XAMPP MySQL is running
- [ ] Database `budget_tracker_db` exists
- [ ] Backend server is running (`python backend/manage.py runserver`)
- [ ] Frontend server is running (`npm run dev` in frontend directory)
- [ ] A superuser account exists (create with `python backend/manage.py createsuperuser`)

## Test 1: Authentication Flow

### 1.1 Login with Invalid Credentials
- [ ] Navigate to `http://localhost:5173/login`
- [ ] Enter incorrect username/password
- [ ] Click "Login"
- [ ] **Expected**: Error message displayed, user remains on login page

### 1.2 Login with Valid Credentials
- [ ] Navigate to `http://localhost:5173/login`
- [ ] Enter correct superuser credentials
- [ ] Click "Login"
- [ ] **Expected**: Redirected to dashboard, user info displayed in navbar

### 1.3 Protected Routes Without Authentication
- [ ] Open browser in incognito/private mode
- [ ] Try to access `http://localhost:5173/` directly
- [ ] **Expected**: Automatically redirected to login page

### 1.4 Token Expiration Handling
- [ ] Login successfully
- [ ] Wait for token to expire (or manually delete access_token from localStorage)
- [ ] Try to perform any action (e.g., view students)
- [ ] **Expected**: Automatically redirected to login page

### 1.5 Logout Functionality
- [ ] Login successfully
- [ ] Click "Logout" button in navbar
- [ ] **Expected**: Redirected to login page, cannot access protected routes

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 2: Student Management (CRUD Operations)

### 2.1 Create Student
- [ ] Login and navigate to Students page
- [ ] Click "Add Student" button
- [ ] Fill in all required fields:
  - Student ID: `2024-TEST-001`
  - Full Name: `John Doe`
  - Email: `john.doe@test.com`
  - Phone: `09123456789`
  - Enrollment Year: `2024`
  - Program: `BS Information Technology`
- [ ] Click "Save"
- [ ] **Expected**: Success message, student appears in table

### 2.2 Read/List Students
- [ ] Navigate to Students page
- [ ] **Expected**: Table displays all students with correct data
- [ ] **Expected**: Pagination controls visible if more than 20 students

### 2.3 Read Single Student
- [ ] Click on a student row or "View" button
- [ ] **Expected**: Student details displayed correctly

### 2.4 Update Student
- [ ] Click "Edit" button for a student
- [ ] Modify the full name to `John Updated Doe`
- [ ] Click "Save"
- [ ] **Expected**: Success message, updated name displayed in table

### 2.5 Delete Student
- [ ] Click "Delete" button for a student
- [ ] Confirm deletion in dialog
- [ ] **Expected**: Success message, student removed from table

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 3: Student Data Validation

### 3.1 Invalid Email Format
- [ ] Try to create student with email: `invalid-email`
- [ ] **Expected**: Error message "Enter a valid email address"

### 3.2 Duplicate Student ID
- [ ] Create a student with ID `2024-DUP-001`
- [ ] Try to create another student with same ID
- [ ] **Expected**: Error message about duplicate student ID

### 3.3 Duplicate Email
- [ ] Create a student with email `duplicate@test.com`
- [ ] Try to create another student with same email
- [ ] **Expected**: Error message about duplicate email

### 3.4 Invalid Phone Number
- [ ] Try to create student with phone: `abc123`
- [ ] **Expected**: Error message about invalid phone format

### 3.5 Invalid Enrollment Year
- [ ] Try to create student with enrollment year: `2100`
- [ ] **Expected**: Error message about invalid year range

### 3.6 Missing Required Fields
- [ ] Try to create student without filling full name
- [ ] **Expected**: Error message "This field is required"

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 4: Payment Management (CRUD Operations)

### 4.1 Create Payment
- [ ] Navigate to Payments page
- [ ] Click "Add Payment" button
- [ ] Fill in all required fields:
  - Student: Select from dropdown
  - Amount: `15000.00`
  - Payment Date: Today's date
  - Payment Method: `Bank Transfer`
  - Status: `Completed`
  - Reference Number: `PAY-2024-TEST-001`
  - Notes: `Test payment`
- [ ] Click "Save"
- [ ] **Expected**: Success message, payment appears in table with student name

### 4.2 Read/List Payments
- [ ] Navigate to Payments page
- [ ] **Expected**: Table displays all payments with student names
- [ ] **Expected**: Status badges color-coded correctly

### 4.3 Read Single Payment
- [ ] Click on a payment row or "View" button
- [ ] **Expected**: Payment details with nested student information displayed

### 4.4 Update Payment
- [ ] Click "Edit" button for a payment
- [ ] Change amount to `16000.00`
- [ ] Change status to `Pending`
- [ ] Click "Save"
- [ ] **Expected**: Success message, updated data displayed

### 4.5 Delete Payment
- [ ] Click "Delete" button for a payment
- [ ] Confirm deletion
- [ ] **Expected**: Success message, payment removed from table

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 5: Payment Data Validation

### 5.1 Negative Amount
- [ ] Try to create payment with amount: `-1000`
- [ ] **Expected**: Error message "Amount must be a positive value"

### 5.2 Zero Amount
- [ ] Try to create payment with amount: `0`
- [ ] **Expected**: Error message about invalid amount

### 5.3 Duplicate Reference Number
- [ ] Create payment with reference: `PAY-DUP-001`
- [ ] Try to create another payment with same reference
- [ ] **Expected**: Error message about duplicate reference number

### 5.4 Missing Required Fields
- [ ] Try to create payment without selecting student
- [ ] **Expected**: Error message "Student is required"

### 5.5 Invalid Date Format
- [ ] Try to enter invalid date
- [ ] **Expected**: Date picker prevents invalid input or shows error

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 6: Fee Management (CRUD Operations)

### 6.1 Create Fee
- [ ] Navigate to Fees page (if implemented) or use API directly
- [ ] Create fee with:
  - Fee Name: `Tuition Fee`
  - Amount: `25000.00`
  - Academic Year: `2024-2025`
  - Fee Type: `Tuition`
  - Description: `Annual tuition fee`
- [ ] **Expected**: Success message, fee created

### 6.2 Read/List Fees
- [ ] View fees list
- [ ] **Expected**: All fees displayed with correct data

### 6.3 Update Fee
- [ ] Edit a fee, change amount to `26000.00`
- [ ] **Expected**: Success message, updated amount displayed

### 6.4 Delete Fee
- [ ] Delete a fee
- [ ] **Expected**: Success message, fee removed

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 7: Fee Data Validation

### 7.1 Invalid Academic Year Format
- [ ] Try to create fee with academic year: `2024`
- [ ] **Expected**: Error message "Academic year must be in format YYYY-YYYY"

### 7.2 Non-Consecutive Years
- [ ] Try to create fee with academic year: `2024-2026`
- [ ] **Expected**: Error message about consecutive years

### 7.3 Negative Amount
- [ ] Try to create fee with amount: `-5000`
- [ ] **Expected**: Error message about positive value

### 7.4 Empty Fee Name
- [ ] Try to create fee without fee name
- [ ] **Expected**: Error message "Fee name is required"

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 8: Filtering and Search

### 8.1 Filter Students by Enrollment Year
- [ ] On Students page, use filter/search for enrollment year `2024`
- [ ] **Expected**: Only students from 2024 displayed

### 8.2 Search Students by Name
- [ ] Enter student name in search box
- [ ] **Expected**: Filtered results show matching students

### 8.3 Search Students by Student ID
- [ ] Enter student ID in search box
- [ ] **Expected**: Matching student(s) displayed

### 8.4 Filter Payments by Student
- [ ] On Payments page, select a student from filter dropdown
- [ ] **Expected**: Only payments for that student displayed

### 8.5 Filter Payments by Status
- [ ] Select status filter (e.g., "Pending")
- [ ] **Expected**: Only payments with that status displayed

### 8.6 Filter Payments by Date Range
- [ ] Set date range filter
- [ ] **Expected**: Only payments within date range displayed

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 9: Pagination

### 9.1 Students Pagination
- [ ] Create more than 20 students (if not already present)
- [ ] Navigate to Students page
- [ ] **Expected**: Pagination controls visible
- [ ] Click "Next" page
- [ ] **Expected**: Next set of students displayed
- [ ] **Expected**: Page number updates correctly

### 9.2 Payments Pagination
- [ ] Create more than 20 payments
- [ ] Navigate to Payments page
- [ ] **Expected**: Pagination works correctly

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 10: Dashboard

### 10.1 Dashboard Statistics
- [ ] Navigate to Dashboard
- [ ] **Expected**: Total students count displayed correctly
- [ ] **Expected**: Total payments sum displayed correctly
- [ ] **Expected**: Pending payments count displayed correctly

### 10.2 Recent Activity
- [ ] **Expected**: Recent payments list displayed
- [ ] **Expected**: Data is current and accurate

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 11: Error Handling

### 11.1 Network Error Handling
- [ ] Stop the backend server
- [ ] Try to perform any action in frontend
- [ ] **Expected**: User-friendly error message displayed
- [ ] **Expected**: Application doesn't crash

### 11.2 404 Error Handling
- [ ] Try to access non-existent resource (e.g., `/api/students/99999/`)
- [ ] **Expected**: Appropriate 404 error message

### 11.3 400 Bad Request Handling
- [ ] Submit form with invalid data
- [ ] **Expected**: Validation errors displayed inline with form fields
- [ ] **Expected**: Error messages are clear and helpful

### 11.4 401 Unauthorized Handling
- [ ] Access API without token
- [ ] **Expected**: Redirected to login page

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 12: Responsive Design

### 12.1 Desktop View (1920x1080)
- [ ] Test all pages at desktop resolution
- [ ] **Expected**: Layout looks professional and organized
- [ ] **Expected**: All elements properly aligned

### 12.2 Tablet View (768x1024)
- [ ] Resize browser to tablet size
- [ ] **Expected**: Layout adapts appropriately
- [ ] **Expected**: Navigation remains functional

### 12.3 Mobile View (375x667)
- [ ] Resize browser to mobile size
- [ ] **Expected**: Layout is mobile-friendly
- [ ] **Expected**: Tables are scrollable or stacked
- [ ] **Expected**: Forms are usable on small screens

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 13: Complete User Flow

### 13.1 End-to-End Workflow
- [ ] Login as admin
- [ ] Create a new student
- [ ] Create a fee structure for current academic year
- [ ] Record a payment for the student
- [ ] View dashboard to see updated statistics
- [ ] Search for the student
- [ ] Edit the payment status
- [ ] View payment history for the student
- [ ] Logout
- [ ] **Expected**: All operations complete successfully without errors

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 14: Data Integrity

### 14.1 Cascade Delete
- [ ] Create a student with payments
- [ ] Delete the student
- [ ] Check if related payments are handled correctly
- [ ] **Expected**: System handles deletion according to cascade rules

### 14.2 Referential Integrity
- [ ] Try to create payment for non-existent student ID
- [ ] **Expected**: Error message about invalid student reference

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Test 15: Performance

### 15.1 Page Load Times
- [ ] Measure time to load Students page with 100+ records
- [ ] **Expected**: Page loads in under 3 seconds

### 15.2 Search Performance
- [ ] Search in large dataset (100+ students)
- [ ] **Expected**: Results appear quickly (under 1 second)

### 15.3 API Response Times
- [ ] Check network tab for API response times
- [ ] **Expected**: Most API calls complete in under 500ms

**Status**: ✅ PASS / ❌ FAIL  
**Notes**: _______________________________________________

---

## Summary

**Total Tests**: 15 categories  
**Passed**: _____  
**Failed**: _____  
**Completion Date**: _____  
**Tester Name**: _____  

### Critical Issues Found:
1. _______________________________________________
2. _______________________________________________
3. _______________________________________________

### Recommendations:
1. _______________________________________________
2. _______________________________________________
3. _______________________________________________

### Overall Assessment:
- [ ] System is ready for production
- [ ] System needs minor fixes
- [ ] System needs major fixes
- [ ] System is not ready

**Additional Notes**:
_______________________________________________
_______________________________________________
_______________________________________________
