import api from './api';

/**
 * Service for managing payment transactions
 * Handles API calls for payment transaction CRUD operations
 */
const paymentTransactionService = {
  /**
   * Get all payment transactions with optional filters
   * @param {Object} filters - Filter options (payment, payment_method, student)
   * @returns {Promise<Array>} Array of payment transaction records
   */
  getTransactions: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      
      // Add filters to query params
      if (filters.payment) params.append('payment', filters.payment);
      if (filters.payment_method) params.append('payment_method', filters.payment_method);
      if (filters.student) params.append('payment__student', filters.student);
      
      const queryString = params.toString();
      const url = queryString ? `/payment-transactions/?${queryString}` : '/payment-transactions/';
      
      const response = await api.get(url);
      // Handle paginated response from Django REST Framework
      return response.data.results || response.data;
    } catch (error) {
      console.error('Error fetching payment transactions:', error);
      throw {
        message: error.response?.data?.detail || 'Failed to fetch payment transactions',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Get a single payment transaction by ID
   * @param {number} id - Transaction ID
   * @returns {Promise<Object>} Payment transaction record
   */
  getTransaction: async (id) => {
    try {
      const response = await api.get(`/payment-transactions/${id}/`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching transaction ${id}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to fetch transaction details',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Create a new payment transaction
   * @param {Object} data - Transaction data (payment, amount_paid, payment_date, payment_method, reference_number, remarks)
   * @returns {Promise<Object>} Created payment transaction record
   */
  createTransaction: async (data) => {
    try {
      const response = await api.post('/payment-transactions/', data);
      return response.data;
    } catch (error) {
      console.error('Error creating payment transaction:', error);
      throw {
        message: error.response?.data?.detail || 'Failed to create payment transaction',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Update an existing payment transaction
   * @param {number} id - Transaction ID
   * @param {Object} data - Updated transaction data
   * @returns {Promise<Object>} Updated payment transaction record
   */
  updateTransaction: async (id, data) => {
    try {
      const response = await api.put(`/payment-transactions/${id}/`, data);
      return response.data;
    } catch (error) {
      console.error(`Error updating transaction ${id}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to update payment transaction',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Delete a payment transaction
   * @param {number} id - Transaction ID
   * @returns {Promise<void>}
   */
  deleteTransaction: async (id) => {
    try {
      const response = await api.delete(`/payment-transactions/${id}/`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting transaction ${id}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to delete payment transaction',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  // Backward compatibility aliases
  getAllTransactions: async (filters = {}) => paymentTransactionService.getTransactions(filters),
};

export default paymentTransactionService;
