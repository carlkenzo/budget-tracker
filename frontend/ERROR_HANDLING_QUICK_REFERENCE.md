# Error Handling Quick Reference

Quick reference guide for implementing error handling in the payment transactions feature.

## 🚀 Quick Start

### 1. Show Toast Notification

```jsx
import { useToast } from '../context/ToastContext';

const { showSuccess, showError, showWarning, showInfo } = useToast();

// Success
showSuccess('Payment created successfully');

// Error
showError('Failed to create payment');

// Warning
showWarning('Payment amount exceeds balance');

// Info
showInfo('Processing payment...');
```

### 2. Form with Inline Validation

```jsx
import { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage, extractFieldErrors } from '../utils/errorHandler';

function MyForm() {
  const { showSuccess, showError } = useToast();
  const [formData, setFormData] = useState({ amount: '' });
  const [formErrors, setFormErrors] = useState({});
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user types
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await api.post('/endpoint', formData);
      showSuccess('Success!');
    } catch (error) {
      // Extract field errors
      const fieldErrors = extractFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
      } else {
        showError(formatErrorMessage(error));
      }
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        name="amount"
        value={formData.amount}
        onChange={handleChange}
        className={formErrors.amount ? 'border-red-500' : ''}
      />
      {formErrors.amount && (
        <p className="text-red-600 text-sm">{formErrors.amount}</p>
      )}
      <button type="submit">Submit</button>
    </form>
  );
}
```

### 3. Confirmation Dialog

```jsx
import { useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';

function MyComponent() {
  const { showSuccess, showError } = useToast();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await api.delete('/endpoint');
      showSuccess('Deleted successfully');
      setShowConfirm(false);
    } catch (error) {
      showError(formatErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };
  
  return (
    <>
      <button onClick={() => setShowConfirm(true)}>Delete</button>
      
      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Item"
        message="Are you sure?"
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </>
  );
}
```

### 4. Using useApiCall Hook

```jsx
import { useApiCall } from '../hooks/useApiCall';
import ErrorDisplay from '../components/ErrorDisplay';
import LoadingSpinner from '../components/LoadingSpinner';

function MyComponent() {
  const { execute, loading, error, data, retry, isRetrying } = useApiCall(
    myApiFunction,
    {
      showSuccessToast: true,
      successMessage: 'Success!',
      onSuccess: (data) => console.log(data)
    }
  );
  
  useEffect(() => {
    execute();
  }, []);
  
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorDisplay error={error} onRetry={retry} isRetrying={isRetrying} />;
  
  return <div>{/* Render data */}</div>;
}
```

### 5. Error Display Component

```jsx
import ErrorDisplay from '../components/ErrorDisplay';

// Full layout
<ErrorDisplay
  error={error}
  onRetry={handleRetry}
  isRetrying={isRetrying}
  onDismiss={() => setError(null)}
/>

// Compact layout
<ErrorDisplay
  error={error}
  onRetry={handleRetry}
  compact
/>
```

## 📋 Common Patterns

### Pattern 1: API Call with Loading and Error States

```jsx
const [data, setData] = useState(null);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

const fetchData = async () => {
  setLoading(true);
  setError(null);
  
  try {
    const result = await api.get('/endpoint');
    setData(result.data);
  } catch (err) {
    setError(formatErrorMessage(err));
    showError(formatErrorMessage(err));
  } finally {
    setLoading(false);
  }
};
```

### Pattern 2: Form Submission with Validation

```jsx
const handleSubmit = async (e) => {
  e.preventDefault();
  
  // Client-side validation
  if (!validateForm()) {
    showError('Please fix validation errors');
    return;
  }
  
  setIsSubmitting(true);
  
  try {
    await api.post('/endpoint', formData);
    showSuccess('Success!');
    resetForm();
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
```

### Pattern 3: Delete with Confirmation

```jsx
const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, item: null });
const [isDeleting, setIsDeleting] = useState(false);

const handleDeleteClick = (item) => {
  setDeleteConfirm({ isOpen: true, item });
};

const handleConfirmDelete = async () => {
  setIsDeleting(true);
  try {
    await api.delete(`/endpoint/${deleteConfirm.item.id}`);
    showSuccess('Deleted successfully');
    setDeleteConfirm({ isOpen: false, item: null });
    refreshData();
  } catch (error) {
    showError(formatErrorMessage(error));
  } finally {
    setIsDeleting(false);
  }
};
```

## 🛠️ Utility Functions

### formatErrorMessage(error)
Converts API errors to user-friendly messages.

```jsx
import { formatErrorMessage } from '../utils/errorHandler';

try {
  await api.post('/endpoint', data);
} catch (error) {
  const message = formatErrorMessage(error);
  showError(message);
}
```

### extractFieldErrors(error)
Extracts field-specific validation errors.

```jsx
import { extractFieldErrors } from '../utils/errorHandler';

try {
  await api.post('/endpoint', data);
} catch (error) {
  const fieldErrors = extractFieldErrors(error);
  setFormErrors(fieldErrors);
}
```

### isRetryableError(error)
Checks if error can be retried.

```jsx
import { isRetryableError } from '../utils/errorHandler';

if (isRetryableError(error)) {
  // Show retry button
}
```

### getErrorTitle(error)
Gets user-friendly error title.

```jsx
import { getErrorTitle } from '../utils/errorHandler';

const title = getErrorTitle(error); // "Network Error", "Server Error", etc.
```

### getErrorSeverity(error)
Gets error severity level.

```jsx
import { getErrorSeverity } from '../utils/errorHandler';

const severity = getErrorSeverity(error); // "error", "warning", or "info"
```

### getSuggestedAction(error)
Gets suggested action for user.

```jsx
import { getSuggestedAction } from '../utils/errorHandler';

const action = getSuggestedAction(error); // "Please check your internet connection..."
```

## 🎨 Component Props

### Toast Context
```jsx
const { showSuccess, showError, showWarning, showInfo } = useToast();

showSuccess(message, duration?) // duration in ms, default 5000
showError(message, duration?)
showWarning(message, duration?)
showInfo(message, duration?)
```

### ConfirmDialog
```jsx
<ConfirmDialog
  isOpen={boolean}           // Required
  onClose={function}         // Required
  onConfirm={function}       // Required
  title={string}             // Required
  message={string}           // Required
  confirmText={string}       // Default: "Confirm"
  cancelText={string}        // Default: "Cancel"
  variant={string}           // "danger" | "warning" | "info", default: "danger"
  isLoading={boolean}        // Default: false
  children={ReactNode}       // Optional additional content
/>
```

### ErrorDisplay
```jsx
<ErrorDisplay
  error={Error|Object}       // Required
  onRetry={function}         // Optional
  onDismiss={function}       // Optional
  showRetry={boolean}        // Optional, auto-detected
  isRetrying={boolean}       // Default: false
  className={string}         // Optional
  compact={boolean}          // Default: false
/>
```

### useApiCall Hook
```jsx
const {
  execute,      // Function to call API
  loading,      // Boolean loading state
  error,        // Error object or null
  data,         // Response data or null
  retry,        // Function to retry last call
  isRetrying,   // Boolean retry state
  reset         // Function to reset all state
} = useApiCall(
  apiFunction,  // Required: async function
  {
    showSuccessToast: boolean,      // Default: false
    successMessage: string,          // Default: "Operation completed successfully"
    showErrorToast: boolean,         // Default: true
    onSuccess: function,             // Optional callback
    onError: function,               // Optional callback
    retryOnError: boolean            // Default: true
  }
);
```

## 🔧 API Configuration

### Skip Retry for Specific Request
```jsx
api.post('/endpoint', data, { skipRetry: true });
```

### Allow Retry for POST Request
```jsx
api.post('/endpoint', data, { allowRetry: true });
```

## 📊 Error Status Codes

| Code | Message | Retryable |
|------|---------|-----------|
| Network | "Network error. Please check your internet connection." | ✓ |
| 400 | "Invalid request. Please check your input." | ✗ |
| 401 | "Authentication failed. Please log in again." | ✗ |
| 403 | "You do not have permission to perform this action." | ✗ |
| 404 | "The requested resource was not found." | ✗ |
| 408 | "Request timeout. Please try again." | ✓ |
| 409 | "A conflict occurred." | ✗ |
| 422 | "Validation error. Please check your input." | ✗ |
| 429 | "Too many requests. Please wait and try again." | ✓ |
| 500 | "Server error. Please try again later." | ✓ |
| 503 | "Service temporarily unavailable." | ✓ |

## 💡 Tips

1. **Always show user feedback** - Use toasts for all operations
2. **Clear errors on input** - Remove field errors when user types
3. **Disable during submission** - Prevent double submissions
4. **Show loading states** - Provide visual feedback
5. **Use confirmation for deletes** - Protect against accidental deletions
6. **Provide retry for network errors** - Help users recover from temporary issues
7. **Log errors** - Use console.error for debugging

## 📚 Full Documentation

For complete documentation, see:
- `frontend/src/utils/ERROR_HANDLING_IMPLEMENTATION.md`
- `frontend/ERROR_HANDLING_SUMMARY.md`

## 🧪 Test Component

View all patterns in action:
```jsx
import ErrorHandlingDemo from './components/ErrorHandlingDemo';
```
