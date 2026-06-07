import api from './api';

/**
 * Service for managing payment records
 * Handles API calls for payment CRUD operations and related data
 */
const paymentService = {
  /**
   * Get all payments with optional filters
   * @param {Object} filters - Filter options (payment_event, student, status, year_level)
   * @returns {Promise<Array>} Array of payment records
   */
  getPayments: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      
      // Add filters to query params
      if (filters.payment_event) params.append('payment_event', filters.payment_event);
      if (filters.student) params.append('student', filters.student);
      if (filters.status) params.append('status', filters.status);
      if (filters.year_level) params.append('student__year_level', filters.year_level);
      
      const queryString = params.toString();
      const url = queryString ? `/payments/?${queryString}` : '/payments/';
      
      const response = await api.get(url);
      // Handle paginated response from Django REST Framework
      return response.data.results || response.data;
    } catch (error) {
      console.error('Error fetching payments:', error);
      throw {
        message: error.response?.data?.detail || 'Failed to fetch payments',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Get payments for a specific student
   * @param {number} studentId - Student ID
   * @returns {Promise<Array>} Array of payment records for the student
   */
  getPaymentsByStudent: async (studentId) => {
    try {
      const response = await api.get(`/payments/?student=${studentId}`);
      // Handle paginated response from Django REST Framework
      return response.data.results || response.data;
    } catch (error) {
      console.error(`Error fetching payments for student ${studentId}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to fetch student payments',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Get a single payment by ID
   * @param {number} id - Payment ID
   * @returns {Promise<Object>} Payment record
   */
  getPayment: async (id) => {
    try {
      const response = await api.get(`/payments/${id}/`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching payment ${id}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to fetch payment details',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Create a new payment record
   * @param {Object} data - Payment data (payment_event, student, total_amount_due, notes)
   * @returns {Promise<Object>} Created payment record
   */
  createPayment: async (data) => {
    try {
      const response = await api.post('/payments/', data);
      return response.data;
    } catch (error) {
      console.error('Error creating payment:', error);
      throw {
        message: error.response?.data?.detail || 'Failed to create payment',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Update an existing payment record
   * @param {number} id - Payment ID
   * @param {Object} data - Updated payment data
   * @returns {Promise<Object>} Updated payment record
   */
  updatePayment: async (id, data) => {
    try {
      const response = await api.put(`/payments/${id}/`, data);
      return response.data;
    } catch (error) {
      console.error(`Error updating payment ${id}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to update payment',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Delete a payment record
   * @param {number} id - Payment ID
   * @returns {Promise<void>}
   */
  deletePayment: async (id) => {
    try {
      const response = await api.delete(`/payments/${id}/`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting payment ${id}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to delete payment',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Get payment summary with transaction statistics
   * @param {number} id - Payment ID
   * @returns {Promise<Object>} Payment summary with transaction stats
   */
  getPaymentSummary: async (id) => {
    try {
      const response = await api.get(`/payments/${id}/summary/`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching payment summary ${id}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to fetch payment summary',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  /**
   * Get all transactions for a specific payment
   * @param {number} id - Payment ID
   * @returns {Promise<Array>} Array of payment transactions
   */
  getPaymentTransactions: async (id) => {
    try {
      const response = await api.get(`/payments/${id}/transactions/`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching transactions for payment ${id}:`, error);
      throw {
        message: error.response?.data?.detail || 'Failed to fetch payment transactions',
        status: error.response?.status,
        errors: error.response?.data
      };
    }
  },

  // Backward compatibility aliases
  getAllPayments: async (filters = {}) => paymentService.getPayments(filters),
};

export default paymentService;
