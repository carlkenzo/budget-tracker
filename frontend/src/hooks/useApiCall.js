import { useState, useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage, isRetryableError } from '../utils/errorHandler';

/**
 * Custom hook for making API calls with built-in error handling, loading states, and retry logic
 * 
 * @param {Function} apiFunction - The API function to call
 * @param {Object} options - Configuration options
 * @param {boolean} options.showSuccessToast - Whether to show success toast (default: false)
 * @param {string} options.successMessage - Custom success message
 * @param {boolean} options.showErrorToast - Whether to show error toast (default: true)
 * @param {Function} options.onSuccess - Callback function on success
 * @param {Function} options.onError - Callback function on error
 * @param {boolean} options.retryOnError - Whether to allow manual retry (default: true)
 * 
 * @returns {Object} - { execute, loading, error, data, retry, isRetrying }
 * 
 * @example
 * const { execute, loading, error, data, retry } = useApiCall(
 *   paymentService.createPayment,
 *   {
 *     showSuccessToast: true,
 *     successMessage: 'Payment created successfully',
 *     onSuccess: (data) => console.log('Success:', data)
 *   }
 * );
 * 
 * // Call the API
 * await execute(paymentData);
 * 
 * // Retry on error
 * if (error) {
 *   await retry();
 * }
 */
export const useApiCall = (apiFunction, options = {}) => {
  const {
    showSuccessToast = false,
    successMessage = 'Operation completed successfully',
    showErrorToast = true,
    onSuccess,
    onError,
    retryOnError = true,
  } = options;

  const { showSuccess, showError } = useToast();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [lastArgs, setLastArgs] = useState(null);

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);
      setLastArgs(args);

      try {
        const result = await apiFunction(...args);
        setData(result);

        if (showSuccessToast) {
          showSuccess(successMessage);
        }

        if (onSuccess) {
          onSuccess(result);
        }

        return result;
      } catch (err) {
        console.error('API call error:', err);
        
        const errorMessage = formatErrorMessage(err);
        setError({
          message: errorMessage,
          originalError: err,
          isRetryable: isRetryableError(err),
          retriesExhausted: err.retriesExhausted || false,
          totalRetries: err.totalRetries || 0,
        });

        if (showErrorToast) {
          // Add retry information to error message if retries were exhausted
          const toastMessage = err.retriesExhausted
            ? `${errorMessage} (Failed after ${err.totalRetries} retries)`
            : errorMessage;
          showError(toastMessage);
        }

        if (onError) {
          onError(err);
        }

        throw err;
      } finally {
        setLoading(false);
        setIsRetrying(false);
      }
    },
    [apiFunction, showSuccessToast, successMessage, showErrorToast, onSuccess, onError, showSuccess, showError]
  );

  const retry = useCallback(async () => {
    if (!lastArgs || !retryOnError) {
      return;
    }

    setIsRetrying(true);
    return execute(...lastArgs);
  }, [lastArgs, retryOnError, execute]);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
    setIsRetrying(false);
    setLastArgs(null);
  }, []);

  return {
    execute,
    loading,
    error,
    data,
    retry,
    isRetrying,
    reset,
  };
};

export default useApiCall;
