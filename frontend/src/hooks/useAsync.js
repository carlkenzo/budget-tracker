import { useState, useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage } from '../utils/errorHandler';

/**
 * Custom hook for handling async operations with loading and error states
 * @param {Function} asyncFunction - The async function to execute
 * @param {Object} options - Configuration options
 * @param {boolean} options.showSuccessToast - Whether to show success toast (default: false)
 * @param {boolean} options.showErrorToast - Whether to show error toast (default: true)
 * @param {string} options.successMessage - Custom success message
 * @param {Function} options.onSuccess - Callback on success
 * @param {Function} options.onError - Callback on error
 * @returns {Object} - { execute, loading, error, data, reset }
 */
export const useAsync = (asyncFunction, options = {}) => {
  const {
    showSuccessToast = false,
    showErrorToast = true,
    successMessage = 'Operation completed successfully',
    onSuccess,
    onError,
  } = options;

  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  const execute = useCallback(
    async (...args) => {
      try {
        setLoading(true);
        setError(null);
        
        const result = await asyncFunction(...args);
        setData(result);
        
        if (showSuccessToast) {
          showSuccess(successMessage);
        }
        
        if (onSuccess) {
          onSuccess(result);
        }
        
        return result;
      } catch (err) {
        const errorMessage = formatErrorMessage(err);
        setError(errorMessage);
        
        if (showErrorToast) {
          showError(errorMessage);
        }
        
        if (onError) {
          onError(err);
        }
        
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [asyncFunction, showSuccessToast, showErrorToast, successMessage, onSuccess, onError, showSuccess, showError]
  );

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);

  return {
    execute,
    loading,
    error,
    data,
    reset,
  };
};

export default useAsync;
