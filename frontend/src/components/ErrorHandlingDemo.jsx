import { useState } from 'react';
import { useApiCall } from '../hooks/useApiCall';
import ErrorDisplay from './ErrorDisplay';
import LoadingSpinner from './LoadingSpinner';
import { useToast } from '../context/ToastContext';

/**
 * ErrorHandlingDemo Component
 * 
 * Demonstrates comprehensive error handling patterns including:
 * - Toast notifications for success/error
 * - Inline validation errors
 * - Confirmation dialogs for destructive actions
 * - User-friendly error messages
 * - Automatic and manual retry mechanisms
 * - Loading states
 * 
 * This component serves as a reference implementation for error handling
 * patterns used throughout the payment transactions feature.
 */
function ErrorHandlingDemo() {
  const { showSuccess, showError, showWarning, showInfo } = useToast();
  const [formData, setFormData] = useState({ name: '', amount: '' });
  const [formErrors, setFormErrors] = useState({});

  // Example API call with useApiCall hook
  const {
    execute: submitForm,
    loading,
    error,
    data,
    retry,
    isRetrying,
    reset,
  } = useApiCall(
    async (data) => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      // Simulate different error scenarios for demo
      const random = Math.random();
      if (random < 0.3) {
        // Simulate network error
        throw { message: 'Network Error' };
      } else if (random < 0.5) {
        // Simulate validation error
        throw {
          response: {
            status: 400,
            data: {
              name: ['This field is required'],
              amount: ['Amount must be positive'],
            },
          },
        };
      } else if (random < 0.7) {
        // Simulate server error
        throw {
          response: {
            status: 500,
            data: { detail: 'Internal server error' },
          },
        };
      }
      
      return { success: true, data };
    },
    {
      showSuccessToast: true,
      successMessage: 'Form submitted successfully!',
      onSuccess: (result) => {
        console.log('Success callback:', result);
        setFormData({ name: '', amount: '' });
        setFormErrors({});
      },
      onError: (err) => {
        console.error('Error callback:', err);
        // Extract field errors if present
        if (err.response?.data && typeof err.response.data === 'object') {
          const fieldErrors = {};
          Object.keys(err.response.data).forEach((key) => {
            if (Array.isArray(err.response.data[key])) {
              fieldErrors[key] = err.response.data[key][0];
            }
          });
          if (Object.keys(fieldErrors).length > 0) {
            setFormErrors(fieldErrors);
          }
        }
      },
    }
  );

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    // Clear field error when user types
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Client-side validation
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    }
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      errors.amount = 'Amount must be positive';
    }
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      showError('Please fix the validation errors');
      return;
    }
    
    // Submit form
    try {
      await submitForm(formData);
    } catch (err) {
      // Error is already handled by useApiCall
    }
  };

  const handleReset = () => {
    reset();
    setFormData({ name: '', amount: '' });
    setFormErrors({});
  };

  const demoToasts = () => {
    showSuccess('This is a success message!');
    setTimeout(() => showError('This is an error message!'), 1000);
    setTimeout(() => showWarning('This is a warning message!'), 2000);
    setTimeout(() => showInfo('This is an info message!'), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-jpcs-gray-dark mb-2">
          Error Handling Demo
        </h1>
        <p className="text-jpcs-gray">
          Comprehensive demonstration of error handling patterns used in the payment transactions feature.
        </p>
      </div>

      {/* Toast Demo */}
      <div className="bg-white rounded-xl shadow-tech p-6 border border-jpcs-blue-100">
        <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
          1. Toast Notifications
        </h2>
        <p className="text-jpcs-gray mb-4">
          Toast notifications appear in the top-right corner for success, error, warning, and info messages.
        </p>
        <button
          onClick={demoToasts}
          className="px-4 py-2 bg-jpcs-blue text-white rounded-lg hover:bg-jpcs-blue-dark transition-all"
        >
          Show Toast Examples
        </button>
      </div>

      {/* Form with Validation */}
      <div className="bg-white rounded-xl shadow-tech p-6 border border-jpcs-blue-100">
        <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
          2. Inline Validation Errors
        </h2>
        <p className="text-jpcs-gray mb-4">
          Form fields show validation errors inline when submission fails.
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`w-full px-4 py-2 border-2 rounded-lg focus:ring-2 focus:ring-jpcs-blue transition-all ${
                formErrors.name ? 'border-red-500' : 'border-jpcs-blue-100'
              }`}
              placeholder="Enter your name"
            />
            {formErrors.name && (
              <p className="text-red-600 text-sm mt-1 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formErrors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="amount" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Amount *
            </label>
            <input
              type="number"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleInputChange}
              step="0.01"
              className={`w-full px-4 py-2 border-2 rounded-lg focus:ring-2 focus:ring-jpcs-blue transition-all ${
                formErrors.amount ? 'border-red-500' : 'border-jpcs-blue-100'
              }`}
              placeholder="0.00"
            />
            {formErrors.amount && (
              <p className="text-red-600 text-sm mt-1 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formErrors.amount}
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading || isRetrying}
              className="px-6 py-2 bg-jpcs-blue text-white rounded-lg hover:bg-jpcs-blue-dark disabled:bg-gray-400 disabled:cursor-not-allowed transition-all flex items-center gap-2"
            >
              {(loading || isRetrying) && <LoadingSpinner size="sm" />}
              {loading || isRetrying ? 'Submitting...' : 'Submit Form'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-6 py-2 border-2 border-jpcs-gray-200 text-jpcs-gray-dark rounded-lg hover:bg-jpcs-gray-50 transition-all"
            >
              Reset
            </button>
          </div>
        </form>

        {/* Success State */}
        {data && !error && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800 font-semibold">✓ Form submitted successfully!</p>
            <pre className="text-xs text-green-700 mt-2 overflow-auto">
              {JSON.stringify(data, null, 2)}
            </pre>
          </div>
        )}

        {/* Error State with Retry */}
        {error && (
          <div className="mt-4">
            <ErrorDisplay
              error={error}
              onRetry={retry}
              isRetrying={isRetrying}
              onDismiss={reset}
            />
          </div>
        )}
      </div>

      {/* API Error Examples */}
      <div className="bg-white rounded-xl shadow-tech p-6 border border-jpcs-blue-100">
        <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
          3. Error Display Component
        </h2>
        <p className="text-jpcs-gray mb-4">
          The ErrorDisplay component automatically styles errors based on severity and provides retry functionality.
        </p>
        
        <div className="space-y-4">
          <ErrorDisplay
            error={{
              message: 'Network error. Please check your internet connection.',
              originalError: { message: 'Network Error' },
            }}
            onRetry={() => console.log('Retry clicked')}
          />

          <ErrorDisplay
            error={{
              message: 'Invalid request. Please check your input.',
              originalError: { response: { status: 400 } },
            }}
            compact
          />

          <ErrorDisplay
            error={{
              message: 'Server error. Please try again later.',
              originalError: { response: { status: 500 } },
              retriesExhausted: true,
              totalRetries: 3,
            }}
            onRetry={() => console.log('Manual retry clicked')}
          />
        </div>
      </div>

      {/* Feature Summary */}
      <div className="bg-jpcs-blue-50 rounded-xl p-6 border border-jpcs-blue-200">
        <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
          Error Handling Features
        </h2>
        <ul className="space-y-2 text-jpcs-gray-dark">
          <li className="flex items-start gap-2">
            <span className="text-jpcs-blue font-bold">✓</span>
            <span><strong>Toast Notifications:</strong> Success, error, warning, and info messages</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-jpcs-blue font-bold">✓</span>
            <span><strong>Inline Validation:</strong> Field-specific error messages with visual indicators</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-jpcs-blue font-bold">✓</span>
            <span><strong>Confirmation Dialogs:</strong> Used for destructive actions (see TransactionHistory)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-jpcs-blue font-bold">✓</span>
            <span><strong>User-Friendly Messages:</strong> Automatic error message formatting based on HTTP status</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-jpcs-blue font-bold">✓</span>
            <span><strong>Automatic Retry:</strong> Network and server errors retry up to 3 times with exponential backoff</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-jpcs-blue font-bold">✓</span>
            <span><strong>Manual Retry:</strong> Users can manually retry failed operations</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-jpcs-blue font-bold">✓</span>
            <span><strong>Loading States:</strong> Visual feedback during async operations</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-jpcs-blue font-bold">✓</span>
            <span><strong>Error Categorization:</strong> Errors categorized by severity (error, warning, info)</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

export default ErrorHandlingDemo;
