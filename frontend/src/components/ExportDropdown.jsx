import { useState } from 'react';
import LoadingSpinner from './LoadingSpinner';
import { useToast } from '../context/ToastContext';
import paymentEventService from '../services/paymentEventService';
import { formatErrorMessage } from '../utils/errorHandler';

/**
 * ExportDropdown Component
 * 
 * Button for exporting payment records to CSV format.
 * Handles file download with progress indication.
 * 
 * Features:
 * - Export to CSV format
 * - Shows record count
 * - Loading spinner during export
 * - Success/error notifications
 * 
 * @param {Object} props
 * @param {number} props.paymentEventId - Payment event ID to export
 * @param {string} props.currentFilter - Current status filter applied (optional)
 * @param {number} props.recordCount - Number of records to be exported
 * 
 * @example
 * <ExportDropdown
 *   paymentEventId={123}
 *   currentFilter="pending"
 *   recordCount={45}
 * />
 */
function ExportDropdown({ paymentEventId, currentFilter, recordCount }) {
  const { showSuccess, showError } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    console.log('[ExportDropdown] handleExport called');
    
    // Validate paymentEventId
    if (!paymentEventId) {
      console.error('[ExportDropdown] Payment event ID is missing');
      showError('Payment event ID is missing');
      return;
    }

    console.log('[ExportDropdown] Starting export with:', {
      paymentEventId,
      paymentEventIdType: typeof paymentEventId,
      currentFilter,
      recordCount
    });

    setIsExporting(true);

    try {
      // Ensure paymentEventId is a number
      const eventId = parseInt(paymentEventId);
      if (isNaN(eventId)) {
        throw new Error(`Invalid payment event ID: ${paymentEventId}`);
      }
      
      console.log('[ExportDropdown] Calling exportPaymentRecords with eventId:', eventId);
      
      // Call export API
      const blob = await paymentEventService.exportPaymentRecords(
        eventId,
        'csv',
        currentFilter
      );

      console.log('[ExportDropdown] Export successful, blob:', {
        size: blob.size,
        type: blob.type
      });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Set filename
      const timestamp = new Date().toISOString().split('T')[0];
      const filterSuffix = currentFilter ? `-${currentFilter}` : '';
      link.download = `payment-event-${eventId}${filterSuffix}-${timestamp}.csv`;
      
      console.log('[ExportDropdown] Triggering download:', link.download);
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log('[ExportDropdown] Download triggered successfully');
      
      // Show success notification
      showSuccess(`Successfully exported ${recordCount} record${recordCount !== 1 ? 's' : ''} to CSV`);
    } catch (err) {
      console.error('[ExportDropdown] Error exporting payment records:', err);
      console.error('[ExportDropdown] Error message:', err.message);
      console.error('[ExportDropdown] Error response:', err.response);
      console.error('[ExportDropdown] Error status:', err.response?.status);
      console.error('[ExportDropdown] Error data:', err.response?.data);
      const errorMessage = formatErrorMessage(err);
      showError(errorMessage);
    } finally {
      setIsExporting(false);
      console.log('[ExportDropdown] Export process completed');
    }
  };

  return (
    <button
      onClick={() => {
        console.log('[ExportDropdown] Button clicked!');
        handleExport();
      }}
      disabled={isExporting || recordCount === 0}
      className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed font-semibold shadow-tech hover:shadow-xl transition-all transform hover:scale-105 active:scale-95"
      aria-label="Export payment records to CSV"
      title={recordCount === 0 ? 'No records to export' : `Export ${recordCount} record${recordCount !== 1 ? 's' : ''} to CSV`}
    >
      {isExporting ? (
        <>
          <LoadingSpinner size="sm" />
          <span className="hidden sm:inline">Exporting...</span>
          <span className="sm:hidden">...</span>
        </>
      ) : (
        <>
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="hidden sm:inline">Export CSV</span>
          <span className="sm:hidden">CSV</span>
        </>
      )}
    </button>
  );
}

export default ExportDropdown;
