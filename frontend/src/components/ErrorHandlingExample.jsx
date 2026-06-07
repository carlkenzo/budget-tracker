import { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import ConfirmDialog from './ConfirmDialog';
import LoadingSpinner from './LoadingSpinner';
import { formatErrorMessage, extractFieldErrors } from '../utils/errorHandler';

/**
 * Example component demonstrating all error handling features
 * This is for reference and testing purposes only
 */
function ErrorHandlingExample() {
  const { showSuccess, showError, showWarning, showInfo } = useToast();
  const [showConfirm, setShowConfirm] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [formErrors, setFormErrors] = useState({});

  // Example 1: Using useAsync hook
  const { execute: fetchData, loading: fetchLoading, error: fetchError, data } = useAsync(
    async () => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return { message: 'Data loaded successfully' };
    },
    {
      showSuccessToast: true,
      successMessage: 'Data loaded!',
      showErrorToast: true,
    }
  );

  // Example 2: Manual error handling with toast
  const handleManualAction = async () => {
    try {
      // Simulate API call
      await new Promise((resolve, reject) => {
        setTimeout(() => {
          // Simulate random success/failure
          Math.random() > 0.5 ? resolve() : reject(new Error('Random error'));
        }, 1000);
      });
      showSuccess('Action completed successfully');
    } catch (error) {
      showError(formatErrorMessage(error));
    }
  };

  // Example 3: Form validation with inline errors
  const handleFormSubmit = (e) => {
    e.preventDefault();
    const errors = {};
    
    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    }
    
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Email is invalid';
    }
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      showError('Please fix the validation errors');
      return;
    }
    
    setFormErrors({});
    showSuccess('Form submitted successfully');
  };

  // Example 4: Confirmation dialog for destructive action
  const handleDelete = () => {
    setShowConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      // Simulate delete API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      showSuccess('Item deleted successfully');
      setShowConfirm(false);
    } catch (error) {
      showError(formatErrorMessage(error));
    }
  };

  // Example 5: Different toast types
  const showToastExamples = () => {
    showSuccess('This is a success message');
    setTimeout(() => showError('This is an error message'), 500);
    setTimeout(() => showWarning('This is a warning message'), 1000);
    setTimeout(() => showInfo('This is an info message'), 1500);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="bg-white rounded-2xl shadow-tech p-8 border border-jpcs-blue-100">
        <h1 className="text-3xl font-bold text-jpcs-gray-dark mb-6">
          Error Handling Examples
        </h1>
        <p className="text-jpcs-gray mb-6">
          This component demonstrates all error handling features. Check the code for implementation details.
        </p>

        {/* Example 1: useAsync Hook */}
        <div className="mb-8 p-6 bg-jpcs-blue-50 rounded-xl border border-jpcs-blue-200">
          <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
            1. useAsync Hook
          </h2>
          <p className="text-sm text-jpcs-gray mb-4">
            Automatic loading and error state management
          </p>
          <button
            onClick={fetchData}
            disabled={fetchLoading}
            className="px-6 py-3 bg-jpcs-blue text-white rounded-xl hover:bg-jpcs-blue-dark disabled:bg-gray-400 flex items-center gap-2 font-semibold transition-all"
          >
            {fetchLoading && <LoadingSpinner size="sm" />}
            {fetchLoading ? 'Loading...' : 'Fetch Data'}
          </button>
          {fetchError && (
            <p className="text-red-600 text-sm mt-2">{fetchError}</p>
          )}
          {data && (
            <p className="text-green-600 text-sm mt-2">{data.message}</p>
          )}
        </div>

        {/* Example 2: Manual Error Handling */}
        <div className="mb-8 p-6 bg-yellow-50 rounded-xl border border-yellow-200">
          <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
            2. Manual Error Handling
          </h2>
          <p className="text-sm text-jpcs-gray mb-4">
            Try-catch with toast notifications
          </p>
          <button
            onClick={handleManualAction}
            className="px-6 py-3 bg-yellow-600 text-white rounded-xl hover:bg-yellow-700 font-semibold transition-all"
          >
            Random Success/Error
          </button>
        </div>

        {/* Example 3: Form Validation */}
        <div className="mb-8 p-6 bg-green-50 rounded-xl border border-green-200">
          <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
            3. Form Validation
          </h2>
          <p className="text-sm text-jpcs-gray mb-4">
            Inline validation errors
          </p>
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  if (formErrors.name) {
                    setFormErrors({ ...formErrors, name: '' });
                  }
                }}
                className={`w-full px-4 py-3 border-2 rounded-xl transition-all ${
                  formErrors.name ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {formErrors.name && (
                <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {formErrors.name}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (formErrors.email) {
                    setFormErrors({ ...formErrors, email: '' });
                  }
                }}
                className={`w-full px-4 py-3 border-2 rounded-xl transition-all ${
                  formErrors.email ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {formErrors.email && (
                <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {formErrors.email}
                </p>
              )}
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 font-semibold transition-all"
            >
              Submit Form
            </button>
          </form>
        </div>

        {/* Example 4: Confirmation Dialog */}
        <div className="mb-8 p-6 bg-red-50 rounded-xl border border-red-200">
          <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
            4. Confirmation Dialog
          </h2>
          <p className="text-sm text-jpcs-gray mb-4">
            Confirm destructive actions
          </p>
          <button
            onClick={handleDelete}
            className="px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 font-semibold transition-all"
          >
            Delete Item
          </button>
        </div>

        {/* Example 5: Toast Types */}
        <div className="mb-8 p-6 bg-purple-50 rounded-xl border border-purple-200">
          <h2 className="text-xl font-bold text-jpcs-gray-dark mb-4">
            5. Toast Notifications
          </h2>
          <p className="text-sm text-jpcs-gray mb-4">
            Different toast types
          </p>
          <button
            onClick={showToastExamples}
            className="px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 font-semibold transition-all"
          >
            Show All Toast Types
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={confirmDelete}
        title="Delete Item"
        message="Are you sure you want to delete this item?"
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      >
        <p className="text-sm text-red-600">
          This action cannot be undone.
        </p>
      </ConfirmDialog>
    </div>
  );
}

export default ErrorHandlingExample;
