/**
 * Formats API error responses into user-friendly messages
 * Handles various error response formats with intelligent fallbacks
 * @param {Error} error - The error object from axios
 * @returns {string} - User-friendly error message
 */
export const formatErrorMessage = (error) => {
  // Network error
  if (!error.response) {
    if (error.code === 'ECONNABORTED') {
      return 'Request timeout. The server took too long to respond. Please try again.';
    }
    if (error.code === 'ERR_NETWORK') {
      return 'Network error. Please check your internet connection and try again.';
    }
    return 'Unable to connect to the server. Please check your connection and try again.';
  }

  const { status, data } = error.response;

  // Helper function to extract error message from various formats
  const extractErrorMessage = (data) => {
    if (!data) return null;
    
    // Try common error message fields
    if (data.detail) return data.detail;
    if (data.message) return data.message;
    if (data.error) return data.error;
    if (data.error_message) return data.error_message;
    
    // Try to get first field error if it's a validation error object
    if (typeof data === 'object' && !Array.isArray(data)) {
      const keys = Object.keys(data);
      if (keys.length > 0) {
        const firstKey = keys[0];
        const firstValue = data[firstKey];
        
        // Skip if it's a nested object structure (likely field errors)
        if (firstKey !== 'errors' && firstKey !== 'validation_errors' && firstKey !== 'field_errors') {
          if (Array.isArray(firstValue)) {
            return `${firstKey}: ${firstValue[0]}`;
          }
          if (typeof firstValue === 'string') {
            return `${firstKey}: ${firstValue}`;
          }
        }
      }
    }
    
    return null;
  };

  // Try to extract a specific error message first
  const specificMessage = extractErrorMessage(data);

  // Handle specific status codes
  switch (status) {
    case 400:
      return specificMessage || 'Invalid request. Please check your input and try again.';

    case 401:
      return specificMessage || 'Authentication failed. Please log in again.';

    case 403:
      return specificMessage || 'You do not have permission to perform this action.';

    case 404:
      return specificMessage || 'The requested resource was not found.';

    case 408:
      return specificMessage || 'Request timeout. Please try again.';

    case 409:
      return specificMessage || 'A conflict occurred. The resource may already exist.';

    case 422:
      return specificMessage || 'Validation error. Please check your input.';

    case 429:
      return specificMessage || 'Too many requests. Please wait a moment and try again.';

    case 500:
      return specificMessage || 'Server error. Please try again later.';

    case 502:
      return specificMessage || 'Bad gateway. The server is temporarily unavailable.';

    case 503:
      return specificMessage || 'Service temporarily unavailable. Please try again later.';

    case 504:
      return specificMessage || 'Gateway timeout. The server took too long to respond.';

    default:
      if (status >= 500) {
        return specificMessage || 'Server error. Please try again later.';
      }
      if (status >= 400) {
        return specificMessage || 'An error occurred. Please check your input and try again.';
      }
      return specificMessage || 'An unexpected error occurred. Please try again.';
  }
};

/**
 * Extracts field-specific validation errors from API response
 * Handles nested error structures and various API error formats
 * @param {Error} error - The error object from axios
 * @returns {Object} - Object with field names as keys and error messages as values
 */
export const extractFieldErrors = (error) => {
  if (!error.response?.data) {
    return {};
  }

  const { data } = error.response;
  const fieldErrors = {};

  // Helper function to extract error message from various formats
  const extractMessage = (value) => {
    if (Array.isArray(value)) {
      // Handle array of errors - take first one
      return value[0];
    } else if (typeof value === 'string') {
      return value;
    } else if (typeof value === 'object' && value !== null) {
      // Handle nested error objects
      if (value.message) return value.message;
      if (value.error) return value.error;
      if (value.detail) return value.detail;
      // Try to extract first value from nested object
      const firstKey = Object.keys(value)[0];
      if (firstKey) return extractMessage(value[firstKey]);
    }
    return null;
  };

  // Handle different error response formats
  
  // Format 1: Direct field errors object (most common)
  // { "field_name": ["error message"], "another_field": "error" }
  if (typeof data === 'object' && !data.detail && !data.message && !data.error) {
    Object.keys(data).forEach((key) => {
      const message = extractMessage(data[key]);
      if (message) {
        fieldErrors[key] = message;
      }
    });
    return fieldErrors;
  }

  // Format 2: Errors nested under 'errors' key
  // { "errors": { "field_name": ["error message"] } }
  if (data.errors && typeof data.errors === 'object') {
    Object.keys(data.errors).forEach((key) => {
      const message = extractMessage(data.errors[key]);
      if (message) {
        fieldErrors[key] = message;
      }
    });
    return fieldErrors;
  }

  // Format 3: Validation errors nested under 'validation_errors' key
  // { "validation_errors": { "field_name": "error message" } }
  if (data.validation_errors && typeof data.validation_errors === 'object') {
    Object.keys(data.validation_errors).forEach((key) => {
      const message = extractMessage(data.validation_errors[key]);
      if (message) {
        fieldErrors[key] = message;
      }
    });
    return fieldErrors;
  }

  // Format 4: Field errors in array format
  // { "field_errors": [{ "field": "field_name", "message": "error" }] }
  if (Array.isArray(data.field_errors)) {
    data.field_errors.forEach((error) => {
      if (error.field && error.message) {
        fieldErrors[error.field] = error.message;
      }
    });
    return fieldErrors;
  }

  return fieldErrors;
};

/**
 * Checks if an error is a network error
 * @param {Error} error - The error object from axios
 * @returns {boolean} - True if it's a network error
 */
export const isNetworkError = (error) => {
  return !error.response && error.message === 'Network Error';
};

/**
 * Checks if an error is a server error (5xx)
 * @param {Error} error - The error object from axios
 * @returns {boolean} - True if it's a server error
 */
export const isServerError = (error) => {
  return error.response && error.response.status >= 500 && error.response.status < 600;
};

/**
 * Checks if an error is a client error (4xx)
 * @param {Error} error - The error object from axios
 * @returns {boolean} - True if it's a client error
 */
export const isClientError = (error) => {
  return error.response && error.response.status >= 400 && error.response.status < 500;
};

/**
 * Checks if an error is retryable
 * @param {Error} error - The error object from axios
 * @returns {boolean} - True if the error is retryable
 */
export const isRetryableError = (error) => {
  // Network errors are retryable
  if (isNetworkError(error)) {
    return true;
  }

  // Server errors (5xx) are retryable
  if (isServerError(error)) {
    return true;
  }

  // 408 Request Timeout is retryable
  if (error.response?.status === 408) {
    return true;
  }

  // 429 Too Many Requests is retryable (with rate limiting)
  if (error.response?.status === 429) {
    return true;
  }

  return false;
};

/**
 * Gets the HTTP status code from an error
 * @param {Error} error - The error object from axios
 * @returns {number|null} - HTTP status code or null if not available
 */
export const getErrorStatus = (error) => {
  return error.response?.status || null;
};

/**
 * Formats validation errors for display
 * @param {Object} fieldErrors - Object with field names as keys and error messages as values
 * @returns {string} - Formatted error message
 */
export const formatValidationErrors = (fieldErrors) => {
  const errors = Object.entries(fieldErrors);
  if (errors.length === 0) return '';
  
  if (errors.length === 1) {
    return errors[0][1];
  }
  
  return `Multiple validation errors: ${errors.map(([field, msg]) => `${field}: ${msg}`).join(', ')}`;
};

/**
 * Gets a user-friendly error title based on error type
 * @param {Error} error - The error object from axios
 * @returns {string} - Error title
 */
export const getErrorTitle = (error) => {
  if (isNetworkError(error)) {
    return 'Connection Error';
  }

  const status = getErrorStatus(error);
  
  switch (status) {
    case 400:
      return 'Invalid Request';
    case 401:
      return 'Authentication Required';
    case 403:
      return 'Access Denied';
    case 404:
      return 'Not Found';
    case 408:
      return 'Request Timeout';
    case 409:
      return 'Conflict';
    case 422:
      return 'Validation Error';
    case 429:
      return 'Too Many Requests';
    case 500:
      return 'Server Error';
    case 503:
      return 'Service Unavailable';
    default:
      if (status >= 500) {
        return 'Server Error';
      }
      return 'Error';
  }
};

/**
 * Gets error severity level
 * @param {Error} error - The error object from axios
 * @returns {string} - Severity level: 'error', 'warning', 'info'
 */
export const getErrorSeverity = (error) => {
  if (isNetworkError(error)) {
    return 'error';
  }

  const status = getErrorStatus(error);

  if (status === 401 || status === 403) {
    return 'warning';
  }

  if (status === 404 || status === 409) {
    return 'info';
  }

  if (status >= 500) {
    return 'error';
  }

  if (status >= 400) {
    return 'warning';
  }

  return 'info';
};

/**
 * Checks if error has field-specific validation errors
 * @param {Error} error - The error object from axios
 * @returns {boolean} - True if error has field errors
 */
export const hasFieldErrors = (error) => {
  const fieldErrors = extractFieldErrors(error);
  return Object.keys(fieldErrors).length > 0;
};

/**
 * Gets a suggested action for the user based on error type
 * @param {Error} error - The error object from axios
 * @returns {string} - Suggested action message
 */
export const getSuggestedAction = (error) => {
  if (isNetworkError(error)) {
    return 'Please check your internet connection and try again.';
  }

  const status = getErrorStatus(error);

  switch (status) {
    case 400:
    case 422:
      return 'Please check your input and try again.';
    case 401:
      return 'Please log in again to continue.';
    case 403:
      return 'You do not have permission to perform this action. Contact your administrator if you believe this is an error.';
    case 404:
      return 'The requested resource could not be found. It may have been deleted or moved.';
    case 408:
      return 'The request took too long. Please try again.';
    case 409:
      return 'This action conflicts with existing data. Please refresh and try again.';
    case 429:
      return 'You have made too many requests. Please wait a moment and try again.';
    case 500:
    case 503:
      return 'The server is experiencing issues. Please try again later.';
    default:
      if (isRetryableError(error)) {
        return 'This error may be temporary. Please try again.';
      }
      return 'Please try again or contact support if the problem persists.';
  }
};

/**
 * Safely extracts error information from unexpected error formats
 * Used as a fallback when standard error extraction fails
 * @param {Error} error - The error object
 * @returns {Object} - Object with title, message, and canRetry properties
 */
export const safeExtractError = (error) => {
  const result = {
    title: 'Error',
    message: 'An unexpected error occurred',
    canRetry: false,
    timestamp: new Date().toISOString(),
  };

  try {
    // Try standard error extraction first
    result.title = getErrorTitle(error);
    result.message = formatErrorMessage(error);
    result.canRetry = isRetryableError(error);
  } catch (extractionError) {
    // If extraction fails, try to get basic info
    console.error('[ErrorHandler] Error during error extraction:', extractionError);
    
    if (error.message) {
      result.message = error.message;
    }
    
    if (error.response?.status) {
      result.title = `Error ${error.response.status}`;
    }
  }

  return result;
};

/**
 * Comprehensive error logging utility for API errors
 * Logs all relevant error information with timestamps and context
 * @param {string} componentName - Name of the component where error occurred
 * @param {string} operation - Description of the operation that failed
 * @param {Error} error - The error object
 * @param {Object} context - Additional context (payload, params, etc.)
 */
export const logApiError = (componentName, operation, error, context = {}) => {
  const timestamp = new Date().toISOString();
  const prefix = `[${componentName}]`;
  
  console.group(`${prefix} ${operation} Failed - ${timestamp}`);
  
  // Log basic error info
  console.error(`${prefix} Operation:`, operation);
  console.error(`${prefix} Error:`, error.message);
  
  // Log request details if available
  if (error.config) {
    console.error(`${prefix} Endpoint:`, error.config.method?.toUpperCase(), error.config.url);
    
    if (error.config.data) {
      try {
        const payload = typeof error.config.data === 'string' 
          ? JSON.parse(error.config.data) 
          : error.config.data;
        console.error(`${prefix} Request Payload:`, payload);
      } catch (e) {
        console.error(`${prefix} Request Payload:`, error.config.data);
      }
    }
    
    if (error.config.params) {
      console.error(`${prefix} Request Params:`, error.config.params);
    }
  }
  
  // Log response details if available
  if (error.response) {
    console.error(`${prefix} Status Code:`, error.response.status);
    console.error(`${prefix} Status Text:`, error.response.statusText);
    console.error(`${prefix} Response Data:`, error.response.data);
    console.error(`${prefix} Response Headers:`, error.response.headers);
  } else {
    console.error(`${prefix} No response received (network error or timeout)`);
    console.error(`${prefix} Error Code:`, error.code);
  }
  
  // Log additional context
  if (Object.keys(context).length > 0) {
    console.error(`${prefix} Additional Context:`, context);
  }
  
  // Log stack trace
  if (error.stack) {
    console.error(`${prefix} Stack Trace:`, error.stack);
  }
  
  console.groupEnd();
};

/**
 * Logs component rendering errors with context
 * @param {string} componentName - Name of the component where error occurred
 * @param {Error} error - The error object
 * @param {Object} errorInfo - React error info with componentStack
 */
export const logRenderError = (componentName, error, errorInfo = {}) => {
  const timestamp = new Date().toISOString();
  const prefix = `[${componentName}]`;
  
  console.group(`${prefix} Rendering Error - ${timestamp}`);
  
  console.error(`${prefix} Component:`, componentName);
  console.error(`${prefix} Error:`, error.message);
  console.error(`${prefix} Error Object:`, error);
  
  if (errorInfo.componentStack) {
    console.error(`${prefix} Component Stack:`, errorInfo.componentStack);
  }
  
  if (error.stack) {
    console.error(`${prefix} Stack Trace:`, error.stack);
  }
  
  console.groupEnd();
};

/**
 * Logs state update failures with before/after state
 * @param {string} componentName - Name of the component
 * @param {string} stateKey - Name of the state being updated
 * @param {*} previousValue - Previous state value
 * @param {*} newValue - New state value that failed
 * @param {Error} error - The error object (if any)
 */
export const logStateUpdateError = (componentName, stateKey, previousValue, newValue, error = null) => {
  const timestamp = new Date().toISOString();
  const prefix = `[${componentName}]`;
  
  console.group(`${prefix} State Update Failed - ${timestamp}`);
  
  console.error(`${prefix} Component:`, componentName);
  console.error(`${prefix} State Key:`, stateKey);
  console.error(`${prefix} Previous Value:`, previousValue);
  console.error(`${prefix} Attempted New Value:`, newValue);
  
  if (error) {
    console.error(`${prefix} Error:`, error.message);
    if (error.stack) {
      console.error(`${prefix} Stack Trace:`, error.stack);
    }
  }
  
  console.groupEnd();
};

/**
 * Logs general errors with context
 * @param {string} componentName - Name of the component or module
 * @param {string} message - Error message
 * @param {Error|Object} errorOrContext - Error object or additional context
 */
export const logError = (componentName, message, errorOrContext = null) => {
  const timestamp = new Date().toISOString();
  const prefix = `[${componentName}]`;
  
  console.error(`${prefix} ${message} - ${timestamp}`);
  
  if (errorOrContext) {
    if (errorOrContext instanceof Error) {
      console.error(`${prefix} Error:`, errorOrContext.message);
      if (errorOrContext.stack) {
        console.error(`${prefix} Stack Trace:`, errorOrContext.stack);
      }
    } else {
      console.error(`${prefix} Context:`, errorOrContext);
    }
  }
};

/**
 * Converts technical error messages to user-friendly messages
 * @param {string} technicalMessage - Technical error message from API
 * @returns {string} - User-friendly error message
 */
export const humanizeErrorMessage = (technicalMessage) => {
  if (!technicalMessage || typeof technicalMessage !== 'string') {
    return 'An error occurred. Please try again.';
  }

  const message = technicalMessage.toLowerCase();

  // Common validation errors
  if (message.includes('required') || message.includes('this field may not be blank')) {
    return 'Please fill in all required fields.';
  }
  
  if (message.includes('invalid') && message.includes('format')) {
    return 'The format of the data you entered is invalid. Please check and try again.';
  }
  
  if (message.includes('must be') && message.includes('number')) {
    return 'Please enter a valid number.';
  }
  
  if (message.includes('must be') && message.includes('positive')) {
    return 'The value must be a positive number.';
  }
  
  if (message.includes('exceeds') || message.includes('too large')) {
    return 'The amount you entered is too large. Please enter a smaller value.';
  }
  
  if (message.includes('duplicate') || message.includes('already exists')) {
    return 'This record already exists. Please check your data.';
  }
  
  // Payment-specific errors
  if (message.includes('payment') && message.includes('not found')) {
    return 'The payment record could not be found. It may have been deleted.';
  }
  
  if (message.includes('amount') && message.includes('exceed')) {
    return 'The payment amount exceeds the total amount due.';
  }
  
  if (message.includes('balance') && message.includes('insufficient')) {
    return 'Insufficient balance for this operation.';
  }
  
  if (message.includes('date') && (message.includes('invalid') || message.includes('past'))) {
    return 'Please enter a valid date.';
  }
  
  // Authentication/Authorization errors
  if (message.includes('unauthorized') || message.includes('not authenticated')) {
    return 'Your session has expired. Please log in again.';
  }
  
  if (message.includes('permission') || message.includes('forbidden')) {
    return 'You do not have permission to perform this action.';
  }
  
  // Network errors
  if (message.includes('network') || message.includes('connection')) {
    return 'Connection error. Please check your internet connection.';
  }
  
  if (message.includes('timeout')) {
    return 'The request took too long. Please try again.';
  }
  
  // Server errors
  if (message.includes('server error') || message.includes('internal error')) {
    return 'A server error occurred. Please try again later.';
  }
  
  // If no match, return the original message (it might already be user-friendly)
  return technicalMessage;
};

/**
 * Gets user-friendly guidance for common error scenarios
 * @param {Error} error - The error object
 * @returns {Object} - Object with message and actions array
 */
export const getErrorGuidance = (error) => {
  const status = getErrorStatus(error);
  const message = error.response?.data?.detail || error.response?.data?.message || error.message || '';
  
  const guidance = {
    message: humanizeErrorMessage(formatErrorMessage(error)),
    actions: [],
    canRetry: isRetryableError(error),
  };

  // Add specific guidance based on error type
  if (isNetworkError(error)) {
    guidance.actions = [
      'Check your internet connection',
      'Try again in a moment',
      'Contact support if the problem persists',
    ];
  } else if (status === 400 || status === 422) {
    guidance.actions = [
      'Review the form for errors',
      'Ensure all required fields are filled',
      'Check that values are in the correct format',
    ];
  } else if (status === 401) {
    guidance.actions = [
      'Log in again to continue',
      'Your session may have expired',
    ];
  } else if (status === 403) {
    guidance.actions = [
      'Contact your administrator for access',
      'You may not have permission for this action',
    ];
  } else if (status === 404) {
    guidance.actions = [
      'The resource may have been deleted',
      'Try refreshing the page',
      'Go back and try again',
    ];
  } else if (status === 409) {
    guidance.actions = [
      'Refresh the page to see current data',
      'The data may have been modified by another user',
    ];
  } else if (status >= 500) {
    guidance.actions = [
      'Try again in a few moments',
      'The server may be experiencing issues',
      'Contact support if the problem continues',
    ];
  } else if (isRetryableError(error)) {
    guidance.actions = [
      'Try again',
      'This error may be temporary',
    ];
  } else {
    guidance.actions = [
      'Review your input and try again',
      'Contact support if you need assistance',
    ];
  }

  return guidance;
};
