import api from './api';

const paymentEventService = {
  /**
   * Fetch all payment events with optional filtering and search
   * @param {Object} params - Query parameters
   * @param {string} params.application_mode - Filter by application mode ('students' or 'year_levels')
   * @param {string} params.academic_year - Filter by academic year (e.g., '2024-2025')
   * @param {string} params.search - Search by event name or description
   * @param {string} params.ordering - Sort field (e.g., '-created_at', 'due_date', 'amount')
   * @returns {Promise<Array>} Array of payment events
   */
  fetchPaymentEvents: async (params = {}) => {
    const response = await api.get('/payment-events/', { params });
    // Handle paginated response from Django REST Framework
    return response.data.results || response.data;
  },

  /**
   * Fetch a single payment event by ID
   * @param {number} id - Payment event ID
   * @returns {Promise<Object>} Payment event details
   */
  fetchPaymentEventDetails: async (id) => {
    const response = await api.get(`/payment-events/${id}/`);
    return response.data;
  },

  /**
   * Create a new payment event
   * @param {Object} data - Payment event data
   * @param {string} data.event_name - Name of the payment event
   * @param {number} data.amount - Amount for the payment event
   * @param {string} data.description - Description of the payment event
   * @param {string} data.academic_year - Academic year (e.g., '2024-2025')
   * @param {string} data.application_mode - 'students' or 'year_levels'
   * @param {Array<number>} data.target_students - Array of student IDs (if application_mode is 'students')
   * @param {Array<string>} data.target_year_levels - Array of year levels (if application_mode is 'year_levels')
   * @param {string} data.due_date - Due date in YYYY-MM-DD format
   * @returns {Promise<Object>} Created payment event
   */
  createPaymentEvent: async (data) => {
    const response = await api.post('/payment-events/', data);
    return response.data;
  },

  /**
   * Update an existing payment event
   * @param {number} id - Payment event ID
   * @param {Object} data - Updated payment event data
   * @returns {Promise<Object>} Updated payment event
   */
  updatePaymentEvent: async (id, data) => {
    const response = await api.put(`/payment-events/${id}/`, data);
    return response.data;
  },

  /**
   * Partially update an existing payment event
   * @param {number} id - Payment event ID
   * @param {Object} data - Partial payment event data
   * @returns {Promise<Object>} Updated payment event
   */
  patchPaymentEvent: async (id, data) => {
    const response = await api.patch(`/payment-events/${id}/`, data);
    return response.data;
  },

  /**
   * Delete a payment event
   * @param {number} id - Payment event ID
   * @param {boolean} forceDelete - If true, cascade delete all associated payments and transactions
   * @returns {Promise<void>}
   */
  deletePaymentEvent: async (id, forceDelete = false) => {
    const params = forceDelete ? { force_delete: 'true' } : {};
    const response = await api.delete(`/payment-events/${id}/`, { params });
    return response.data;
  },

  /**
   * Fetch all payment event records for a specific payment event
   * @param {number} id - Payment event ID
   * @param {Object} params - Query parameters
   * @param {string} params.status - Filter by status ('pending', 'completed', 'failed', 'cancelled')
   * @returns {Promise<Array>} Array of payment event records
   */
  fetchPaymentEventRecords: async (id, params = {}) => {
    const response = await api.get(`/payment-events/${id}/records/`, { params });
    // Handle paginated response from Django REST Framework
    return response.data.results || response.data;
  },

  /**
   * Fetch status summary for a specific payment event
   * @param {number} id - Payment event ID
   * @returns {Promise<Object>} Summary with status counts
   */
  fetchPaymentEventSummary: async (id) => {
    const response = await api.get(`/payment-events/${id}/summary/`);
    return response.data;
  },

  /**
   * Update payment record with new payment transaction
   * @param {number} recordId - Payment event record ID
   * @param {Object} data - Payment data
   * @param {number} data.amount_paid - Amount paid
   * @param {string} data.payment_date - Payment date in YYYY-MM-DD format
   * @param {string} data.payment_method - Payment method (cash, check, bank_transfer, online_payment, other)
   * @param {string} data.reference_number - Optional reference number
   * @param {string} data.remarks - Optional remarks
   * @returns {Promise<Object>} Updated payment event record with transaction details
   */
  updatePaymentRecord: async (recordId, data) => {
    console.log('[PaymentEventService] Updating payment record:', { recordId, data });
    try {
      const response = await api.post(`/payment-event-records/${recordId}/update_payment/`, data);
      console.log('[PaymentEventService] Update successful:', response.data);
      return response.data;
    } catch (error) {
      console.error('[PaymentEventService] Update failed:', error);
      console.error('[PaymentEventService] Error response:', error.response?.data);
      console.error('[PaymentEventService] Error status:', error.response?.status);
      throw error;
    }
  },

  /**
   * Bulk update multiple payment records
   * @param {Array<number>} recordIds - Array of payment event record IDs
   * @param {Object} updateData - Update data to apply to all records
   * @param {string} updateData.status - Optional status to set
   * @param {string} updateData.payment_date - Payment date in YYYY-MM-DD format
   * @param {string} updateData.payment_method - Payment method
   * @param {number} updateData.amount_paid - Optional amount paid (if apply_to_all is true)
   * @param {string} updateData.remarks - Optional remarks
   * @returns {Promise<Object>} Bulk update result with success/failure counts
   */
  bulkUpdatePaymentRecords: async (recordIds, updateData) => {
    console.log('[PaymentEventService] Bulk update request:', {
      record_ids: recordIds,
      update_data: updateData
    });
    
    try {
      const response = await api.post('/payment-event-records/bulk_update/', {
        record_ids: recordIds,
        update_data: updateData,
      });
      
      console.log('[PaymentEventService] Bulk update successful:', response.data);
      return response.data;
    } catch (error) {
      console.error('[PaymentEventService] Bulk update failed:', error);
      console.error('[PaymentEventService] Error response:', error.response?.data);
      console.error('[PaymentEventService] Error status:', error.response?.status);
      throw error;
    }
  },

  /**
   * Export payment records in specified format
   * @param {number} paymentEventId - Payment event ID
   * @param {string} format - Export format ('pdf', 'csv', or 'excel')
   * @param {string} statusFilter - Optional status filter to apply
   * @returns {Promise<Blob>} File blob for download
   */
  exportPaymentRecords: async (paymentEventId, format, statusFilter = null) => {
    // Validate inputs
    if (!paymentEventId || isNaN(paymentEventId)) {
      throw new Error(`Invalid payment event ID: ${paymentEventId}`);
    }
    
    if (!format) {
      throw new Error('Export format is required');
    }

    const params = { export_format: format };
    if (statusFilter) {
      params.status = statusFilter;
    }

    const url = `/payment-events/${paymentEventId}/export/`;
    console.log('[PaymentEventService] Exporting payment records:', {
      paymentEventId,
      format,
      statusFilter,
      params,
      url,
      fullUrl: `${import.meta.env.VITE_API_URL}${url}`
    });

    try {
      const response = await api.get(`/payment-events/${paymentEventId}/export/`, {
        params,
        responseType: 'blob', // Important for file downloads
      });
      
      console.log('[PaymentEventService] Export response received:', {
        status: response.status,
        contentType: response.headers['content-type'],
        blobSize: response.data.size
      });
      
      // Check if the response is actually an error (sometimes errors come as blobs)
      if (response.data.type === 'application/json') {
        // This is likely an error response disguised as a blob
        const text = await response.data.text();
        const errorData = JSON.parse(text);
        console.error('[PaymentEventService] Error response in blob:', errorData);
        throw new Error(errorData.detail || 'Export failed');
      }
      
      return response.data;
    } catch (error) {
      console.error('[PaymentEventService] Export failed:', error);
      console.error('[PaymentEventService] Error response:', error.response);
      
      // If error.response.data is a blob, try to read it
      if (error.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          console.error('[PaymentEventService] Error blob content:', text);
          const errorData = JSON.parse(text);
          error.message = errorData.detail || error.message;
        } catch (e) {
          console.error('[PaymentEventService] Could not parse error blob:', e);
        }
      }
      
      throw error;
    }
  },

  /**
   * Fetch payment transactions for a specific payment
   * @param {number} paymentId - Payment ID
   * @returns {Promise<Array>} Array of payment transactions
   */
  fetchPaymentTransactions: async (paymentId) => {
    const response = await api.get(`/payments/${paymentId}/transactions/`);
    return response.data;
  },
};

export default paymentEventService;
