# Error Handling Implementation Guide

This document describes the comprehensive error handling system implemented for the payment transactions feature.

## Overview

The error handling system provides:
- **Toast notifications** for user feedback
- **Inline validation errors** on forms
- **Confirmation dialogs** for destructive actions
- **User-friendly error messages** based on HTTP status codes
- **Automatic retry mechanism** with exponential backoff
- **Manual retry functionality** for failed operations
- **Error categorization** by severity
- **Loading states** during async operations

## Components

### 1. Toast System

**Location:** `frontend/src/context/ToastContext.jsx`

The toast system provides non-intrusive notifications that appear in the top-right corner.

**Usage:**
```jsx
import { useToast } from '../context/ToastContext';

function MyComponent() {
  const { showSuccess, showError, showWarning, showInfo } = useToast();
  
  // Show success message
  showSuccess('Payment created successfully');
  
  // Show error message
  showError('Failed to create payment');
  
  // Show warning
  showWarning('Payment amount exceeds balance');
  
  // Show info
  showInfo('Processing payment...');
}
```

**Features:**
- Auto-dismiss after 5 seconds (configurable)
- Manual dismiss with close button
- Color-coded by type (success, error, warning, info)
- Stacked display for multiple toasts
- Smooth animations

### 2. Error Handler Utility

**Location:** `frontend/src/utils/errorHandler.js`

Provides utility functions for formatting and categorizing errors.

**Key Functions:**

#### `formatErrorMessage(error)`
Converts API errors into user-friendly messages based on HTTP status codes.

```jsx
import { formatErrorMessage } from '../utils/errorHandler';

try {
  await api.post('/payments/', data);
} catch (error) {
  const message = formatErrorMessage(error);
  showError(message);
}
```

#### `extractFieldErrors(error)`
Extracts field-specific validation errors from API responses.

```jsx
import { extractFieldErrors } from '../utils/errorHandler';

try {
  await api.post('/payments/', data);
} catch (error) {
  const fieldErrors = extractFieldErrors(error);
  setFormErrors(fieldErrors);
}
```

#### `isRetryableError(error)`
Determines if an error can be retried.

```jsx
import { isRetryableError } from '../utils/errorHandler';

if (isRetryableError(error)) {
  // Show retry button
}
```

#### `getErrorTitle(error)`
Gets a user-friendly title for the error.

#### `getErrorSeverity(error)`
Returns error severity: 'error', 'warning', or 'info'.

#### `getSuggestedAction(error)`
Provides a suggested action message for the user.

### 3. API Service with Retry

**Location:** `frontend/src/services/api.js`

Axios instance with automatic retry logic for network and server errors.

**Features:**
- Retries up to 3 times for network errors and 5xx server errors
- Exponential backoff with jitter (1s, 2s, 4s)
- Respects `Retry-After` header from server
- Skips retry for non-idempotent operations (POST, PUT, PATCH, DELETE) by default
- Can be configured per-request

**Configuration:**
```jsx
// Skip retry for a specific request
api.post('/payments/', data, { skipRetry: true });

// Allow retry for POST request
api.post('/payments/', data, { allowRetry: true });
```

**Retry Logic:**
- Network errors: Always retry
- 5xx errors: Retry (except 501, 505)
- 429 (Too Many Requests): Retry with rate limiting
- 408 (Request Timeout): Retry
- 4xx errors: No retry (client errors)

### 4. useApiCall Hook

**Location:** `frontend/src/hooks/useApiCall.js`

Custom hook for making API calls with built-in error handling and retry logic.

**Usage:**
```jsx
import { useApiCall } from '../hooks/useApiCall';

function MyComponent() {
  const { execute, loading, error, data, retry, isRetrying } = useApiCall(
    paymentService.createPayment,
    {
      showSuccessToast: true,
      successMessage: 'Payment created successfully',
      onSuccess: (data) => {
        console.log('Success:', data);
      },
      onError: (error) => {
        console.error('Error:', error);
      }
    }
  );
  
  const handleSubmit = async () => {
    try {
      await execute(paymentData);
    } catch (error) {
      // Error already handled by hook
    }
  };
  
  return (
    <div>
      <button onClick={handleSubmit} disabled={loading}>
        {loading ? 'Submitting...' : 'Submit'}
      </button>
      
      {error && (
        <ErrorDisplay 
          error={error} 
          onRetry={retry}
          isRetrying={isRetrying}
        />
      )}
    </div>
  );
}
```

**Features:**
- Automatic loading state management
- Error state management
- Success/error callbacks
- Optional toast notifications
- Manual retry functionality
- Tracks retry state

### 5. ErrorDisplay Component

**Location:** `frontend/src/components/ErrorDisplay.jsx`

Reusable component for displaying errors with appropriate styling and actions.

**Usage:**
```jsx
import ErrorDisplay from '../components/ErrorDisplay';

function MyComponent() {
  const [error, setError] = useState(null);
  
  return (
    <ErrorDisplay
      error={error}
      onRetry={handleRetry}
      isRetrying={isRetrying}
      onDismiss={() => setError(null)}
    />
  );
}
```

**Props:**
- `error`: Error object or error state from useApiCall
- `onRetry`: Callback for retry action
- `onDismiss`: Callback for dismiss action
- `showRetry`: Whether to show retry button (auto-detected by default)
- `isRetrying`: Whether a retry is in progress
- `className`: Additional CSS classes
- `compact`: Use compact layout

**Features:**
- Automatic severity detection (error, warning, info)
- Color-coded styling
- Contextual icons
- Suggested actions
- Retry button for retryable errors
- Dismiss button
- Shows retry count if retries exhausted

### 6. ConfirmDialog Component

**Location:** `frontend/src/components/ConfirmDialog.jsx`

Reusable confirmation dialog for destructive actions.

**Usage:**
```jsx
import ConfirmDialog from '../components/ConfirmDialog';

function MyComponent() {
  const [showConfirm, setShowConfirm] = useState(false);
  
  return (
    <ConfirmDialog
      isOpen={showConfirm}
      onClose={() => setShowConfirm(false)}
      onConfirm={handleDelete}
      title="Delete Transaction"
      message="Are you sure you want to delete this transaction?"
      confirmText="Delete"
      cancelText="Cancel"
      variant="danger"
      isLoading={isDeleting}
    >
      {/* Optional additional content */}
    </ConfirmDialog>
  );
}
```

**Variants:**
- `danger`: Red styling for destructive actions
- `warning`: Yellow styling for warnings
- `info`: Blue styling for informational confirmations

## Implementation Examples

### Example 1: Form with Validation

```jsx
import { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage, extractFieldErrors } from '../utils/errorHandler';
import paymentService from '../services/paymentService';

function PaymentForm() {
  const { showSuccess, showError } = useToast();
  const [formData, setFormData] = useState({ amount: '', method: 'cash' });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear field error when user types
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };
  
  const validateForm = () => {
    const errors = {};
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      errors.amount = 'Amount must be positive';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      showError('Please fix the validation errors');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await paymentService.createPayment(formData);
      showSuccess('Payment created successfully');
      setFormData({ amount: '', method: 'cash' });
    } catch (error) {
      const fieldErrors = extractFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
      } else {
        showError(formatErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <div>
        <input
          name="amount"
          value={formData.amount}
          onChange={handleChange}
          className={formErrors.amount ? 'border-red-500' : ''}
        />
        {formErrors.amount && (
          <p className="text-red-600 text-sm">{formErrors.amount}</p>
        )}
      </div>
      
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  );
}
```

### Example 2: Using useApiCall Hook

```jsx
import { useApiCall } from '../hooks/useApiCall';
import ErrorDisplay from '../components/ErrorDisplay';
import LoadingSpinner from '../components/LoadingSpinner';

function PaymentList() {
  const { 
    execute: fetchPayments, 
    loading, 
    error, 
    data, 
    retry, 
    isRetrying 
  } = useApiCall(
    paymentService.getPayments,
    {
      showErrorToast: true,
      onSuccess: (data) => {
        console.log('Loaded payments:', data);
      }
    }
  );
  
  useEffect(() => {
    fetchPayments();
  }, []);
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  if (error) {
    return (
      <ErrorDisplay
        error={error}
        onRetry={retry}
        isRetrying={isRetrying}
      />
    );
  }
  
  return (
    <div>
      {data?.map(payment => (
        <div key={payment.id}>{payment.name}</div>
      ))}
    </div>
  );
}
```

### Example 3: Delete with Confirmation

```jsx
import { useState } from 'react';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatErrorMessage } from '../utils/errorHandler';

function TransactionItem({ transaction, onDelete }) {
  const { showSuccess, showError } = useToast();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const handleDeleteClick = () => {
    setShowConfirm(true);
  };
  
  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    
    try {
      await paymentTransactionService.deleteTransaction(transaction.id);
      showSuccess('Transaction deleted successfully');
      setShowConfirm(false);
      onDelete();
    } catch (error) {
      showError(formatErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };
  
  return (
    <>
      <button onClick={handleDeleteClick}>Delete</button>
      
      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction?"
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      >
        <div className="bg-gray-50 p-4 rounded">
          <p>Amount: ${transaction.amount}</p>
          <p>Date: {transaction.date}</p>
        </div>
      </ConfirmDialog>
    </>
  );
}
```

## Error Message Mapping

| HTTP Status | User Message | Severity | Retryable |
|-------------|--------------|----------|-----------|
| Network Error | "Network error. Please check your internet connection." | Error | Yes |
| 400 | "Invalid request. Please check your input." | Warning | No |
| 401 | "Authentication failed. Please log in again." | Warning | No |
| 403 | "You do not have permission to perform this action." | Warning | No |
| 404 | "The requested resource was not found." | Info | No |
| 408 | "Request timeout. Please try again." | Error | Yes |
| 409 | "A conflict occurred. The resource may already exist." | Info | No |
| 422 | "Validation error. Please check your input." | Warning | No |
| 429 | "Too many requests. Please wait and try again." | Warning | Yes |
| 500 | "Server error. Please try again later." | Error | Yes |
| 503 | "Service temporarily unavailable. Please try again later." | Error | Yes |

## Best Practices

1. **Always use toast notifications for user feedback**
   - Success: Operation completed
   - Error: Operation failed
   - Warning: Potential issues
   - Info: Status updates

2. **Show inline validation errors on forms**
   - Display errors next to the relevant field
   - Clear errors when user starts typing
   - Use visual indicators (red border, error icon)

3. **Use confirmation dialogs for destructive actions**
   - Delete operations
   - Irreversible changes
   - Show what will be affected

4. **Provide retry functionality for retryable errors**
   - Network errors
   - Server errors (5xx)
   - Timeout errors

5. **Show loading states during async operations**
   - Disable buttons during submission
   - Show loading spinner
   - Provide feedback text ("Submitting...", "Loading...")

6. **Handle errors at the appropriate level**
   - Form validation: Component level
   - API errors: Service level with toast
   - Critical errors: Error boundary

7. **Log errors for debugging**
   - Console.error for development
   - Error tracking service for production

## Testing Error Handling

Use the ErrorHandlingDemo component to test all error handling patterns:

```jsx
import ErrorHandlingDemo from '../components/ErrorHandlingDemo';

// In your routes
<Route path="/error-demo" element={<ErrorHandlingDemo />} />
```

This component demonstrates:
- Toast notifications
- Inline validation
- Error display with retry
- Loading states
- All error types

## Accessibility

All error handling components follow accessibility best practices:
- ARIA labels and roles
- Keyboard navigation support
- Screen reader friendly
- Focus management
- Color contrast compliance

## Summary

The error handling system provides a comprehensive, user-friendly approach to handling errors throughout the payment transactions feature. It includes:

✓ Toast notifications for all operations
✓ Inline validation errors on forms
✓ Confirmation dialogs for destructive actions
✓ User-friendly error messages
✓ Automatic retry with exponential backoff
✓ Manual retry functionality
✓ Error categorization by severity
✓ Loading states
✓ Accessibility compliance

All components are reusable and follow consistent patterns for easy maintenance and extension.
