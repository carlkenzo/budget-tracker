import api from './api';

/**
 * Dashboard Service
 * Provides API methods for dashboard-specific operations.
 */
const dashboardService = {
  /**
   * Export all payment event records as a CSV summary report.
   * @returns {Promise<Blob>} CSV file blob for download
   */
  exportPaymentSummary: async () => {
    const response = await api.get('/dashboard/export-summary/', {
      responseType: 'blob'
    });
    return response.data;
  }
};

export default dashboardService;
