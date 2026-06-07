# Error Handling Guide

This guide explains the error handling and user feedback system implemented in the Budget Tracker application.

## Overview

The application uses a comprehensive error handling system that includes:
- Toast notifications for user feedback
- Inline validation errors on forms
- Confirmation dialogs for destructive actions
- Loading states for async operations
- Automatic retry mechanism for failed API calls
- Error boundary for catching React errors

## Components

### 1. Toast Notifications

**Location:** `src/context/ToastContext.jsx`, `src/components/Toast.jsx`, `src/components/ToastContainer.jsx`

**Usage:**
```jsx
import { useToast } from '../context/ToastContext';

function MyComponent() {
  const { showSuccess, showError, showWarning, showInfo } = useToast();
  
  const handleAction = async () => {
    try {
      await someApiCall();
      showSuccess('Operation completed successfully');
    } catch (error) {
      showError('Operation failed');
    }
  };
}
```

**Toast Types:**
- `showSuccess(message, duration)` - Green toast for successful operations
- `showError(message, duration)` - Red toast for errors
- `showWarning(message, duration)` - Yellow toast for warnings
- `showInfo(message, duration)` - Blue toast for informational messages

### 2. Error Handler Utility

**Location:** `src/utils/errorHandler.js`

**Functions:**

#### `formatErrorMessage(error)`
Converts API error responses into user-friendly messages.

```jsx
import { formatErrorMessage } from '../utils/errorHandler';

try {
  await api.post('/endpoint', data);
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
  await api.post('/endpoint', data);
} catch (error) {
  const fieldErrors = extractFieldErrors(error);
  setFormErrors(fieldErrors);
}
```

#### Other Utilities
- `isNetworkError(error)` - Check if error is a network error
- `isServerError(error)` - Check if error is a 5xx server error
- `isClientError(error)` - Check if error is a 4xx client error
- `isRetryableError(error)` - Check if error should be retried
- `getErrorStatus(error)` - Get HTTP status code from error
- `formatValidationErrors(fieldErrors)` - Format validation errors for display

### 3. Confirm Dialog Component

**Location:** `src/components/ConfirmDialog.jsx`

**Usage:**
```jsx
import ConfirmDialog from '../components/ConfirmDialog';

function MyComponent() {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteItem();
      showSuccess('Item deleted');
      setShowConfirm(false);
    } catch (error) {
      showError(formatErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };
  
  return (
    <ConfirmDialog
      isOpen={showConfirm}
      onClose={() => setShowConfirm(false)}
      onConfirm={handleDelete}
      title="Delete Item"
      message="Are you sure you want to delete this item?"
      confirmText="Delete"
      cancelText="Cancel"
      variant="danger"
      isLoading={isDeleting}
    >
      <p className="text-sm text-red-600">
        This action cannot be undone.
      </p>
    </ConfirmDialog>
  );
}
```

**Props:**
- `isOpen` (boolean) - Whether dialog is visible
- `onClose` (function) - Called when dialog is closed/cancelled
- `onConfirm` (function) - Called when action is confirmed
- `title` (string) - Dialog title
- `message` (string) - Main message text
- `confirmText` (string) - Confirm button text (default: "Confirm")
- `cancelText` (string) - Cancel button text (default: "Cancel")
- `variant` ('danger' | 'warning' | 'info') - Visual style (default: 'danger')
- `isLoading` (boolean) - Whether action is in progress
- `children` (ReactNode) - Additional content

### 4. Error Boundary

**Location:** `src/components/ErrorBoundary.jsx`

**Usage:**
Wrap your app or specific components to catch React errors:

```jsx
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <YourApp />
    </ErrorBoundary>
  );
}
```

### 5. useAsync Hook

**Location:** `src/hooks/useAsync.js`

**Usage:**
Simplifies handling of async operations with automatic loading and error states:

```jsx
import { useAsync } from '../hooks/useAsync';

function MyComponent() {
  const { execute, loading, error, data } = useAsync(
    async (id) => {
      return await api.get(`/items/${id}`);
    },
    {
      showSuccessToast: true,
      successMessage: 'Item loaded successfully',
      showErrorToast: true,
      onSuccess: (data) => console.log('Success:', data),
      onError: (error) => console.error('Error:', error),
    }
  );
  
  const loadItem = () => {
    execute(itemId);
  };
  
  return (
    <div>
      {loading && <LoadingSpinner />}
      {error && <p className="text-red-600">{error}</p>}
      {data && <div>{/* Display data */}</div>}
      <button onClick={loadItem}>Load Item</button>
    </div>
  );
}
```

### 6. API Retry Mechanism

**Location:** `src/services/api.js`

The base API service automatically retries failed requests:
- Retries network errors and 5xx server errors
- Maximum 2 retries per request
- Exponential backoff (1s, 2s)
- Does not retry 4xx client errors

**Configuration:**
```javascript
// In api.js
const MAX_RETRIES = 2;
const RETRY_DELAY = 1000; // 1 second
```

## Best Practices

### 1. Form Validation

Always display inline validation errors:

```jsx
<input
  type="text"
  value={formData.name}
  onChange={handleChange}
  className={formErrors.name ? 'border-red-500' : 'border-gray-300'}
/>
{formErrors.name && (
  <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
    {formErrors.name}
  </p>
)}
```

### 2. Loading States

Always show loading indicators during async operations:

```jsx
<button
  onClick={handleSubmit}
  disabled={isSubmitting}
  className="px-6 py-3 bg-jpcs-blue text-white rounded-xl disabled:bg-gray-400"
>
  {isSubmitting && <LoadingSpinner size="sm" />}
  {isSubmitting ? 'Saving...' : 'Save'}
</button>
```

### 3. Destructive Actions

Always confirm destructive actions:

```jsx
const handleDelete = () => {
  setShowDeleteConfirm(true);
};

<ConfirmDialog
  isOpen={showDeleteConfirm}
  onClose={() => setShowDeleteConfirm(false)}
  onConfirm={confirmDelete}
  title="Delete Item"
  message="Are you sure?"
  variant="danger"
/>
```

### 4. Error Messages

Use the error handler utility for consistent messages:

```jsx
try {
  await api.post('/endpoint', data);
  showSuccess('Success!');
} catch (error) {
  const fieldErrors = extractFieldErrors(error);
  if (Object.keys(fieldErrors).length > 0) {
    setFormErrors(fieldErrors);
  } else {
    showError(formatErrorMessage(error));
  }
}
```

### 5. Network Error Handling

The retry mechanism handles transient errors automatically, but you should still provide feedback:

```jsx
try {
  const data = await fetchData();
  // Success
} catch (error) {
  if (isNetworkError(error)) {
    showError('Network error. Please check your connection and try again.');
  } else {
    showError(formatErrorMessage(error));
  }
}
```

## Error Scenarios

### Network Errors
- **Automatic:** Retried up to 2 times with exponential backoff
- **User Feedback:** Toast notification with retry suggestion

### Validation Errors (400)
- **Display:** Inline on form fields
- **Fallback:** Toast notification if no field-specific errors

### Authentication Errors (401)
- **Automatic:** Redirect to login page
- **User Feedback:** Toast notification

### Permission Errors (403)
- **User Feedback:** Toast notification with permission message

### Not Found Errors (404)
- **User Feedback:** Toast notification or empty state

### Server Errors (5xx)
- **Automatic:** Retried up to 2 times
- **User Feedback:** Toast notification with retry suggestion

### React Errors
- **Caught by:** ErrorBoundary component
- **User Feedback:** Full-page error UI with reset option

## Testing Error Handling

### Manual Testing Checklist

1. **Form Validation**
   - [ ] Submit form with empty required fields
   - [ ] Submit form with invalid data
   - [ ] Verify inline error messages appear
   - [ ] Verify errors clear when corrected

2. **Network Errors**
   - [ ] Disconnect network and perform action
   - [ ] Verify retry mechanism works
   - [ ] Verify user-friendly error message

3. **Server Errors**
   - [ ] Trigger 500 error from backend
   - [ ] Verify retry mechanism works
   - [ ] Verify error toast appears

4. **Confirmation Dialogs**
   - [ ] Click delete button
   - [ ] Verify confirmation dialog appears
   - [ ] Test cancel button
   - [ ] Test confirm button
   - [ ] Verify loading state during action

5. **Loading States**
   - [ ] Verify spinner appears during async operations
   - [ ] Verify buttons are disabled during loading
   - [ ] Verify loading text is displayed

## Troubleshooting

### Toast Not Appearing
- Ensure component is wrapped in `<ToastProvider>`
- Check that `useToast()` is called inside a component

### Retry Not Working
- Check network tab for actual request count
- Verify error is retryable (network or 5xx)
- Check MAX_RETRIES configuration

### Form Errors Not Displaying
- Verify `extractFieldErrors()` is called
- Check that field names match between frontend and backend
- Ensure error state is properly set

### Confirmation Dialog Not Showing
- Verify `isOpen` prop is true
- Check z-index conflicts
- Ensure dialog is not behind other elements
