import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second base delay
const MAX_RETRY_DELAY = 10000; // 10 seconds max delay

// Helper function to determine if request should be retried
const shouldRetry = (error, config) => {
  // Don't retry if explicitly disabled
  if (config.skipRetry) {
    return false;
  }

  // Don't retry POST/PUT/PATCH requests that might have side effects
  // unless explicitly allowed
  const method = config.method?.toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method) && !config.allowRetry) {
    return false;
  }

  // Retry on network errors
  if (!error.response) {
    return true;
  }

  // Retry on specific 5xx server errors
  const status = error.response.status;
  if (status >= 500 && status < 600) {
    // Don't retry on 501 (Not Implemented) or 505 (HTTP Version Not Supported)
    if (status === 501 || status === 505) {
      return false;
    }
    return true;
  }

  // Retry on 429 (Too Many Requests) with rate limiting
  if (status === 429) {
    return true;
  }

  // Retry on 408 (Request Timeout)
  if (status === 408) {
    return true;
  }

  return false;
};

// Helper function to calculate retry delay with exponential backoff and jitter
const calculateRetryDelay = (retryCount, error) => {
  // Check if server provided a Retry-After header
  const retryAfter = error.response?.headers['retry-after'];
  if (retryAfter) {
    const retryAfterMs = parseInt(retryAfter) * 1000;
    if (!isNaN(retryAfterMs)) {
      return Math.min(retryAfterMs, MAX_RETRY_DELAY);
    }
  }

  // Exponential backoff with jitter
  const exponentialDelay = RETRY_DELAY * Math.pow(2, retryCount - 1);
  const jitter = Math.random() * 500; // Add up to 500ms random jitter
  const totalDelay = exponentialDelay + jitter;

  return Math.min(totalDelay, MAX_RETRY_DELAY);
};

// Helper function to delay execution
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Initialize retry count
    config.retryCount = config.retryCount || 0;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors and retries
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    // Handle 401 errors (authentication)
    if (error.response?.status === 401) {
      // Don't redirect if we're already on the login page
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    // Retry logic for network errors and retryable server errors
    if (shouldRetry(error, config) && config.retryCount < MAX_RETRIES) {
      config.retryCount += 1;
      
      // Calculate delay with exponential backoff
      const retryDelay = calculateRetryDelay(config.retryCount, error);
      
      // Log retry attempt (useful for debugging)
      if (process.env.NODE_ENV === 'development') {
        console.log(
          `Retrying request (attempt ${config.retryCount}/${MAX_RETRIES}) after ${retryDelay}ms:`,
          config.url
        );
      }
      
      // Wait before retrying
      await delay(retryDelay);
      
      // Retry the request
      return api(config);
    }

    // If all retries exhausted, add retry information to error
    if (config.retryCount >= MAX_RETRIES) {
      error.retriesExhausted = true;
      error.totalRetries = config.retryCount;
    }

    return Promise.reject(error);
  }
);

export default api;
