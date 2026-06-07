import { 
  getErrorTitle, 
  getErrorSeverity, 
  getSuggestedAction, 
  isRetryableError 
} from '../utils/errorHandler';

/**
 * ErrorDisplay Component
 * 
 * Displays error messages with appropriate styling, icons, and retry functionality.
 * Automatically determines error severity and provides contextual actions.
 * 
 * @param {Object} props
 * @param {Error|Object} props.error - Error object or error state from useApiCall
 * @param {Function} props.onRetry - Optional callback for retry action
 * @param {Function} props.onDismiss - Optional callback for dismiss action
 * @param {boolean} props.showRetry - Whether to show retry button (default: auto-detect)
 * @param {boolean} props.isRetrying - Whether a retry is in progress
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.compact - Use compact layout (default: false)
 * 
 * @example
 * <ErrorDisplay 
 *   error={error} 
 *   onRetry={handleRetry}
 *   isRetrying={isRetrying}
 * />
 */
function ErrorDisplay({ 
  error, 
  onRetry, 
  onDismiss,
  showRetry,
  isRetrying = false,
  className = '',
  compact = false
}) {
  if (!error) return null;

  // Handle both raw errors and error objects from useApiCall
  const errorObj = error.originalError || error;
  const errorMessage = error.message || 'An unexpected error occurred';
  const title = getErrorTitle(errorObj);
  const severity = getErrorSeverity(errorObj);
  const suggestedAction = getSuggestedAction(errorObj);
  const canRetry = showRetry !== undefined ? showRetry : (isRetryableError(errorObj) && onRetry);

  // Get styling based on severity
  const getSeverityStyles = () => {
    switch (severity) {
      case 'error':
        return {
          container: 'bg-red-50 border-red-200',
          icon: 'text-red-500',
          title: 'text-red-800',
          message: 'text-red-700',
          button: 'bg-red-600 hover:bg-red-700',
        };
      case 'warning':
        return {
          container: 'bg-yellow-50 border-yellow-200',
          icon: 'text-yellow-500',
          title: 'text-yellow-800',
          message: 'text-yellow-700',
          button: 'bg-yellow-600 hover:bg-yellow-700',
        };
      case 'info':
        return {
          container: 'bg-blue-50 border-blue-200',
          icon: 'text-blue-500',
          title: 'text-blue-800',
          message: 'text-blue-700',
          button: 'bg-blue-600 hover:bg-blue-700',
        };
      default:
        return {
          container: 'bg-gray-50 border-gray-200',
          icon: 'text-gray-500',
          title: 'text-gray-800',
          message: 'text-gray-700',
          button: 'bg-gray-600 hover:bg-gray-700',
        };
    }
  };

  const styles = getSeverityStyles();

  const getIcon = () => {
    switch (severity) {
      case 'error':
        return (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        );
      case 'warning':
        return (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        );
      case 'info':
        return (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        );
      default:
        return null;
    }
  };

  if (compact) {
    return (
      <div className={`flex items-center gap-3 p-3 rounded-lg border ${styles.container} ${className}`} role="alert">
        <div className={`flex-shrink-0 ${styles.icon}`}>
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium ${styles.message}`}>{errorMessage}</p>
        </div>
        {canRetry && (
          <button
            onClick={onRetry}
            disabled={isRetrying}
            className={`flex-shrink-0 px-3 py-1 ${styles.button} text-white text-sm rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all`}
            aria-label="Retry"
          >
            {isRetrying ? 'Retrying...' : 'Retry'}
          </button>
        )}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Dismiss"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`rounded-xl border ${styles.container} p-6 ${className}`} role="alert">
      <div className="flex items-start gap-4">
        <div className={`flex-shrink-0 ${styles.icon}`}>
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className={`text-lg font-semibold mb-2 ${styles.title}`}>{title}</h3>
          <p className={`text-sm mb-3 ${styles.message}`}>{errorMessage}</p>
          {suggestedAction && (
            <p className={`text-sm ${styles.message} opacity-80`}>{suggestedAction}</p>
          )}
          {error.retriesExhausted && (
            <p className={`text-xs mt-2 ${styles.message} opacity-70`}>
              Failed after {error.totalRetries} automatic retry attempts.
            </p>
          )}
        </div>
      </div>
      {(canRetry || onDismiss) && (
        <div className="flex justify-end gap-3 mt-4">
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-medium"
              aria-label="Dismiss"
            >
              Dismiss
            </button>
          )}
          {canRetry && (
            <button
              onClick={onRetry}
              disabled={isRetrying}
              className={`px-4 py-2 ${styles.button} text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-2`}
              aria-label="Retry"
            >
              {isRetrying && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              )}
              {isRetrying ? 'Retrying...' : 'Try Again'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ErrorDisplay;
