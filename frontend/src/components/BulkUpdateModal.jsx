import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import LoadingSpinner from './LoadingSpinner';
import StatusBadge from './StatusBadge';
import { useToast } from '../context/ToastContext';
import paymentEventService from '../services/paymentEventService';
import { formatErrorMessage, logApiError, logError, humanizeErrorMessage, getErrorGuidance } from '../utils/errorHandler';

/**
 * BulkUpdateModal Component
 * 
 * Modal dialog for updating multiple student payment records simultaneously.
 * Allows staff to apply common payment details to selected records with progress tracking.
 * 
 * Features:
 * - Bulk status updates for multiple records
 * - Common payment details (date, method, amount)
 * - Progress tracking during bulk operation
 * - Partial success handling with detailed error reporting
 * - Retry functionality for failed updates
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether the modal is open
 * @param {Function} props.onClose - Callback when modal is closed
 * @param {Function} props.onSuccess - Callback when bulk update is successful (receives count)
 * @param {Array<Object>} props.selectedRecords - Array of selected PaymentEventRecord objects
 * @param {Object} props.paymentEvent - PaymentEvent object with event details
 * 
 * @example
 * <BulkUpdateModal
 *   isOpen={isBulkModalOpen}
 *   onClose={() => setIsBulkModalOpen(false)}
 *   onSuccess={(count) => refreshData()}
 *   selectedRecords={selectedRecords}
 *   paymentEvent={paymentEvent}
 * />
 */
function BulkUpdateModal({ isOpen, onClose, onSuccess, selectedRecords = [], paymentEvent }) {
  const { showSuccess, showError } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    status: '',
    payment_date: '',
    payment_method: 'cash',
    amount_paid: '',
    apply_to_all: false,
    remarks: '',
  });

  // UI state
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progress, setProgress] = useState({
    total: 0,
    completed: 0,
    failed: 0,
  });
  const [bulkResults, setBulkResults] = useState(null);
  const [showResults, setShowResults] = useState(false);

  const statusOptions = [
    { value: '', label: 'Keep Current Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'partially_paid', label: 'Partially Paid' },
    { value: 'completed', label: 'Completed' },
  ];

  const paymentMethodOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'check', label: 'Check' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'online_payment', label: 'Online Payment' },
    { value: 'other', label: 'Other' },
  ];

  // Initialize form when modal opens
  useEffect(() => {
    if (isOpen && Array.isArray(selectedRecords) && selectedRecords.length > 0) {
      try {
        const today = new Date().toISOString().split('T')[0];
        
        setFormData({
          status: '',
          payment_date: today,
          payment_method: 'cash',
          amount_paid: '',
          apply_to_all: false,
          remarks: '',
        });
        setFormErrors({});
        setProgress({
          total: selectedRecords.length,
          completed: 0,
          failed: 0,
        });
        setBulkResults(null);
        setShowResults(false);
      } catch (error) {
        logError('BulkUpdateModal', 'Error initializing form', error);
      }
    }
  }, [isOpen, selectedRecords]);

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    
    // Clear error for this field
    if (formErrors[name]) {
      setFormErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const validateForm = () => {
    const errors = {};

    // Payment date validation
    if (!formData.payment_date) {
      errors.payment_date = 'Please select a payment date';
    } else {
      const paymentDate = new Date(formData.payment_date);
      const today = new Date();
      const futureLimit = new Date();
      futureLimit.setDate(today.getDate() + 30);
      const pastLimit = new Date();
      pastLimit.setFullYear(today.getFullYear() - 10);

      if (paymentDate > futureLimit) {
        errors.payment_date = 'Payment date cannot be more than 30 days in the future';
      } else if (paymentDate < pastLimit) {
        errors.payment_date = 'Payment date seems too old. Please check the date';
      }
    }

    // Amount validation (if provided) - allow zero for waivers or marking as paid
    if (formData.amount_paid !== '' && formData.amount_paid !== null && formData.amount_paid !== undefined) {
      const amount = parseFloat(formData.amount_paid);
      if (isNaN(amount) || amount < 0) {
        errors.amount_paid = 'Please enter a valid amount (zero or greater)';
      } else if (amount > 9999999.99) {
        errors.amount_paid = 'Amount is too large. Maximum is ₱9,999,999.99';
      }
    }

    // Remarks validation (optional but with max length)
    if (formData.remarks && formData.remarks.length > 500) {
      errors.remarks = 'Remarks are too long. Please keep it under 500 characters';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      showError('Please fix the validation errors');
      return;
    }

    // Defensive check for selectedRecords
    if (!Array.isArray(selectedRecords) || selectedRecords.length === 0) {
      showError('No records selected');
      return;
    }
    
    // Validate all records have required IDs
    const invalidRecords = selectedRecords.filter(record => !record || !record.id);
    if (invalidRecords.length > 0) {
      console.error('[BulkUpdateModal] Found records without IDs:', invalidRecords);
      showError('Some selected records are invalid. Please refresh and try again.');
      return;
    }

    setIsSubmitting(true);
    setShowResults(false);
    
    // Initialize progress tracking
    setProgress({
      total: selectedRecords.length,
      completed: 0,
      failed: 0,
    });

    try {
      // Prepare update data
      const updateData = {
        payment_date: formData.payment_date,
        payment_method: formData.payment_method,
        remarks: formData.remarks.trim() || undefined,
      };

      // Add status if specified
      if (formData.status) {
        updateData.status = formData.status;
      }

      // Add amount if specified and apply_to_all is checked
      if (formData.amount_paid && formData.apply_to_all) {
        updateData.amount_paid = parseFloat(formData.amount_paid);
      }

      // Extract record IDs
      const recordIds = selectedRecords.map(record => record.id);

      // Log payload before sending
      console.log('[BulkUpdateModal] Preparing bulk update request');
      console.log('[BulkUpdateModal] Record IDs:', recordIds);
      console.log('[BulkUpdateModal] Update data:', updateData);
      console.log('[BulkUpdateModal] Selected records count:', selectedRecords.length);

      // Call bulk update API
      const result = await paymentEventService.bulkUpdatePaymentRecords(recordIds, updateData);
      
      // Validate API response structure
      if (!result || typeof result !== 'object') {
        console.error('[BulkUpdateModal] Invalid API response format:', typeof result);
        console.error('[BulkUpdateModal] Response:', result);
        throw new Error('Invalid response from server');
      }
      
      // Check for required fields with defaults
      const updatedCount = typeof result.updated_count === 'number' ? result.updated_count : 0;
      const failedCount = typeof result.failed_count === 'number' ? result.failed_count : 0;
      
      if (result.updated_count === undefined || result.failed_count === undefined) {
        console.warn('[BulkUpdateModal] Response missing expected count fields');
        console.warn('[BulkUpdateModal] Response data:', result);
      }
      
      // Validate errors array if present
      if (result.errors !== undefined && !Array.isArray(result.errors)) {
        console.warn('[BulkUpdateModal] Response errors field is not an array:', typeof result.errors);
        result.errors = [];
      }
      
      // Log API response
      console.log('[BulkUpdateModal] Bulk update response:', result);
      console.log('[BulkUpdateModal] Updated:', updatedCount, 'Failed:', failedCount);
      
      // Update progress with actual results
      setProgress({
        total: updatedCount + failedCount,
        completed: updatedCount,
        failed: failedCount,
      });

      // Store results for display
      setBulkResults(result);
      setShowResults(true);

      // Show appropriate message using validated counts
      if (failedCount === 0) {
        showSuccess(`Successfully updated ${updatedCount} record${updatedCount !== 1 ? 's' : ''}`);
        
        // Call success callback for full success
        if (onSuccess) {
          onSuccess(updatedCount);
        }
        
        // Close modal after short delay
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        // Partial success - show detailed message
        const successMsg = updatedCount > 0 
          ? `${updatedCount} record${updatedCount !== 1 ? 's' : ''} updated successfully` 
          : 'No records updated';
        const failMsg = `${failedCount} record${failedCount !== 1 ? 's' : ''} failed`;
        showError(`${successMsg}, ${failMsg}. Review errors below and use Retry button.`);
        
        // Call success callback even for partial success to refresh data
        // This ensures the successfully updated records are reflected in the UI
        if (updatedCount > 0 && onSuccess) {
          onSuccess(updatedCount);
        }
      }
    } catch (err) {
      logApiError('BulkUpdateModal', 'Bulk update payment records', err, {
        recordCount: selectedRecords.length,
        recordIds: selectedRecords.map(r => r.id),
        updateData: {
          status: formData.status,
          payment_date: formData.payment_date,
          payment_method: formData.payment_method,
          amount_paid: formData.amount_paid,
          apply_to_all: formData.apply_to_all,
        },
      });
      const guidance = getErrorGuidance(err);
      showError(guidance.message);
      setProgress(prev => ({
        ...prev,
        failed: prev.total - prev.completed,
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetry = async () => {
    // Defensive checks for bulkResults
    if (!bulkResults || !Array.isArray(bulkResults.errors) || bulkResults.errors.length === 0) {
      console.warn('[BulkUpdateModal] No errors to retry');
      return;
    }

    // Get failed record IDs with defensive checks
    const failedRecordIds = bulkResults.errors
      .filter(error => error && error.record_id)
      .map(error => error.record_id);
      
    if (failedRecordIds.length === 0) {
      console.warn('[BulkUpdateModal] No valid failed record IDs found');
      return;
    }
    
    const failedRecords = Array.isArray(selectedRecords)
      ? selectedRecords.filter(record => record && record.id && failedRecordIds.includes(record.id))
      : [];

    if (failedRecords.length === 0) {
      console.warn('[BulkUpdateModal] No matching failed records found in selectedRecords');
      return;
    }

    setIsSubmitting(true);
    setShowResults(false);
    
    // Update progress to show retry in progress
    const previousCompleted = progress.completed;
    setProgress({
      total: progress.total,
      completed: previousCompleted,
      failed: failedRecordIds.length, // Show how many we're retrying
    });

    try {
      // Prepare update data (same as before)
      const updateData = {
        payment_date: formData.payment_date,
        payment_method: formData.payment_method,
        remarks: formData.remarks.trim() || undefined,
      };

      if (formData.status) {
        updateData.status = formData.status;
      }

      if (formData.amount_paid && formData.apply_to_all) {
        updateData.amount_paid = parseFloat(formData.amount_paid);
      }

      console.log('[BulkUpdateModal] Retrying failed records:', failedRecordIds);

      // Retry with failed record IDs
      const result = await paymentEventService.bulkUpdatePaymentRecords(failedRecordIds, updateData);
      
      // Validate API response structure
      if (!result || typeof result !== 'object') {
        console.error('[BulkUpdateModal] Invalid retry API response format:', typeof result);
        console.error('[BulkUpdateModal] Response:', result);
        throw new Error('Invalid response from server');
      }
      
      // Check for required fields with defaults
      const retryUpdatedCount = typeof result.updated_count === 'number' ? result.updated_count : 0;
      const retryFailedCount = typeof result.failed_count === 'number' ? result.failed_count : 0;
      
      if (result.updated_count === undefined || result.failed_count === undefined) {
        console.warn('[BulkUpdateModal] Retry response missing expected count fields');
        console.warn('[BulkUpdateModal] Response data:', result);
      }
      
      // Validate errors array if present
      if (result.errors !== undefined && !Array.isArray(result.errors)) {
        console.warn('[BulkUpdateModal] Retry response errors field is not an array:', typeof result.errors);
        result.errors = [];
      }
      
      console.log('[BulkUpdateModal] Retry response:', result);
      
      // Update progress with retry results using validated counts
      setProgress({
        total: progress.total,
        completed: previousCompleted + retryUpdatedCount,
        failed: retryFailedCount,
      });

      // Store new results
      setBulkResults(result);
      setShowResults(true);

      // Show appropriate message using validated counts
      if (retryFailedCount === 0) {
        showSuccess(`Successfully updated ${retryUpdatedCount} previously failed record${retryUpdatedCount !== 1 ? 's' : ''}. All records now complete!`);
        
        // Call success callback with total updated count
        if (onSuccess) {
          onSuccess(previousCompleted + retryUpdatedCount);
        }
        
        // Close modal after short delay
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        // Still have failures after retry
        const retrySuccessMsg = retryUpdatedCount > 0 
          ? `${retryUpdatedCount} record${retryUpdatedCount !== 1 ? 's' : ''} updated on retry` 
          : 'No additional records updated';
        showError(`${retrySuccessMsg}, but ${retryFailedCount} record${retryFailedCount !== 1 ? 's' : ''} still failed. Review errors below.`);
      }
    } catch (err) {
      logApiError('BulkUpdateModal', 'Retry failed bulk updates', err, {
        failedRecordIds: failedRecordIds,
        retryCount: failedRecordIds.length,
        previousCompleted: previousCompleted,
      });
      const guidance = getErrorGuidance(err);
      showError(guidance.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !isSubmitting) {
      onClose();
    }
  };

  // Early validation with defensive checks
  if (!isOpen) return null;
  
  if (!paymentEvent) {
    console.error('[BulkUpdateModal] Missing required prop: paymentEvent');
    return null;
  }

  // Defensive checks with fallback values
  const selectedCount = Array.isArray(selectedRecords) ? selectedRecords.length : 0;
  const progressPercentage = progress.total > 0 ? (progress.completed / progress.total) * 100 : 0;
  const eventName = paymentEvent?.event_name || 'Unknown Event';

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-slide-in sm:rounded-2xl rounded-xl">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-jpcs-blue-100 p-4 sm:p-6 rounded-t-2xl sm:rounded-t-2xl rounded-t-xl z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="p-2 sm:p-3 bg-jpcs-blue rounded-lg sm:rounded-xl flex-shrink-0">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="bulk-modal-title" className="text-lg sm:text-2xl font-bold text-jpcs-gray-dark truncate">
                  Bulk Update Payment
                </h2>
                <p className="text-xs sm:text-sm text-jpcs-gray mt-1">
                  {selectedCount} record{selectedCount !== 1 ? 's' : ''} selected
                </p>
                <p className="text-xs text-jpcs-gray truncate">
                  {eventName}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="p-2 text-jpcs-gray hover:text-jpcs-gray-dark hover:bg-jpcs-gray-50 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 ml-2"
              aria-label="Close modal"
            >
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Progress Bar (shown during submission) */}
          {isSubmitting && (
            <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-jpcs-blue-50 rounded-xl border border-jpcs-blue-100 animate-slide-up">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-semibold text-jpcs-gray-dark">
                  Processing Updates...
                </p>
                <p className="text-xs sm:text-sm text-jpcs-gray">
                  {progress.completed} / {progress.total}
                </p>
              </div>
              <div className="relative w-full bg-gray-200 rounded-full h-2.5 sm:h-3 overflow-hidden">
                <div 
                  className="h-2.5 sm:h-3 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue rounded-full transition-all duration-300 animate-progress-fill"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
              <p className="text-xs text-jpcs-gray mt-2 text-center animate-pulse-soft">
                {progressPercentage.toFixed(0)}% complete
              </p>
            </div>
          )}

          {/* Results Summary (shown after completion) */}
          {showResults && bulkResults && (
            <div className="mt-3 sm:mt-4 space-y-3 animate-slide-up">
              {/* Success Summary */}
              {bulkResults.updated_count > 0 && (
                <div className="p-3 sm:p-4 bg-green-50 border border-green-200 rounded-xl animate-bounce-in">
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <p className="text-xs sm:text-sm font-semibold text-green-800">
                      Successfully updated {bulkResults.updated_count} record{bulkResults.updated_count !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              )}

              {/* Failure Summary */}
              {bulkResults.failed_count > 0 && (
                <div className="p-3 sm:p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      <p className="text-xs sm:text-sm font-semibold text-red-800">
                        Failed to update {bulkResults.failed_count} record{bulkResults.failed_count !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <button
                      onClick={handleRetry}
                      disabled={isSubmitting}
                      className="w-full sm:w-auto px-3 py-1.5 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95"
                    >
                      Retry Failed
                    </button>
                  </div>
                  
                  {/* Error Details */}
                  {bulkResults.errors && Array.isArray(bulkResults.errors) && bulkResults.errors.length > 0 && (
                    <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                      {bulkResults.errors.map((error, index) => {
                        // Defensive checks for error object
                        if (!error || !error.record_id) {
                          console.warn('[BulkUpdateModal] Invalid error object at index', index, error);
                          return null;
                        }
                        
                        const record = Array.isArray(selectedRecords) 
                          ? selectedRecords.find(r => r?.id === error.record_id) 
                          : null;
                        const studentName = record?.student_data?.full_name || 'Unknown Student';
                        const studentId = record?.student_data?.student_id || '';
                        const displayName = studentId 
                          ? `${studentName} (${studentId})` 
                          : studentName || `Record #${error.record_id}`;
                        const friendlyError = humanizeErrorMessage(error.error || 'Unknown error');
                        
                        return (
                          <div key={index} className="text-xs bg-white p-2 rounded border border-red-200">
                            <p className="font-semibold text-red-900">
                              {displayName}
                            </p>
                            <p className="text-red-700 mt-1">{friendlyError}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5" noValidate>
          {/* Status Dropdown */}
          <div>
            <label htmlFor="status" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Payment Status
              <span className="text-jpcs-gray text-xs font-normal ml-2">(Optional - leave blank to keep current)</span>
            </label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleFormChange}
              disabled={isSubmitting}
              className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Payment Date */}
          <div>
            <label htmlFor="payment_date" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Payment Date *
            </label>
            <input
              type="date"
              id="payment_date"
              name="payment_date"
              value={formData.payment_date}
              onChange={handleFormChange}
              disabled={isSubmitting}
              className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              aria-required="true"
              aria-invalid={!!formErrors.payment_date}
              aria-describedby={formErrors.payment_date ? "payment_date-error" : undefined}
            />
            {formErrors.payment_date && (
              <p id="payment_date-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formErrors.payment_date}
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div>
            <label htmlFor="payment_method" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Payment Method *
            </label>
            <select
              id="payment_method"
              name="payment_method"
              value={formData.payment_method}
              onChange={handleFormChange}
              disabled={isSubmitting}
              className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              aria-required="true"
            >
              {paymentMethodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Amount Paid */}
          <div>
            <label htmlFor="amount_paid" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Amount Paid
              <span className="text-jpcs-gray text-xs font-normal ml-2">(Optional - for marking as paid)</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-jpcs-gray font-semibold">
                ₱
              </span>
              <input
                type="number"
                id="amount_paid"
                name="amount_paid"
                value={formData.amount_paid}
                onChange={handleFormChange}
                disabled={isSubmitting}
                step="0.01"
                min="0"
                max="9999999.99"
                className="w-full pl-8 pr-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="0.00"
                aria-describedby={formErrors.amount_paid ? "amount_paid-error" : undefined}
              />
            </div>
            {formErrors.amount_paid && (
              <p id="amount_paid-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formErrors.amount_paid}
              </p>
            )}
          </div>

          {/* Apply to All Checkbox */}
          <div className="flex items-start gap-3 p-4 bg-jpcs-blue-50 rounded-xl border border-jpcs-blue-100">
            <input
              type="checkbox"
              id="apply_to_all"
              name="apply_to_all"
              checked={formData.apply_to_all}
              onChange={handleFormChange}
              disabled={isSubmitting || !formData.amount_paid}
              className="mt-1 w-4 h-4 text-jpcs-blue border-jpcs-blue-200 rounded focus:ring-jpcs-blue disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <label htmlFor="apply_to_all" className="text-sm text-jpcs-gray-dark">
              <span className="font-semibold">Apply same amount to all selected records</span>
              <p className="text-xs text-jpcs-gray mt-1">
                When checked, the amount entered above will be applied to all {selectedCount} selected record{selectedCount !== 1 ? 's' : ''}. 
                Leave unchecked to only update status and payment details without recording amounts.
              </p>
            </label>
          </div>

          {/* Remarks */}
          <div>
            <label htmlFor="remarks" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Remarks
              <span className="text-jpcs-gray text-xs font-normal ml-2">(Optional, max 500 characters)</span>
            </label>
            <textarea
              id="remarks"
              name="remarks"
              value={formData.remarks}
              onChange={handleFormChange}
              disabled={isSubmitting}
              rows="3"
              maxLength="500"
              className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all resize-none disabled:opacity-50 disabled:cursor-not-allowed"
              placeholder="e.g., Bulk payment processing for November"
              aria-describedby={formErrors.remarks ? "remarks-error" : undefined}
            />
            <div className="flex justify-between items-center mt-1">
              <div>
                {formErrors.remarks && (
                  <p id="remarks-error" className="text-red-600 text-sm flex items-center gap-1" role="alert">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.remarks}
                  </p>
                )}
              </div>
              <span className="text-xs text-jpcs-gray">
                {formData.remarks.length}/500
              </span>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-4 border-t border-jpcs-blue-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 border-2 border-jpcs-gray-200 text-jpcs-gray-dark rounded-xl hover:bg-jpcs-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all"
              aria-label="Cancel"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedCount === 0}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all transform hover:scale-105 active:scale-95"
              aria-label="Submit bulk update"
            >
              {isSubmitting && <LoadingSpinner size="sm" />}
              <span className="truncate">{isSubmitting ? 'Processing...' : `Update ${selectedCount} Record${selectedCount !== 1 ? 's' : ''}`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// PropTypes validation
BulkUpdateModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired,
  selectedRecords: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      payment_event: PropTypes.number.isRequired,
      student: PropTypes.number.isRequired,
      student_data: PropTypes.shape({
        student_id: PropTypes.string,
        full_name: PropTypes.string,
        year_level: PropTypes.string,
      }),
      amount: PropTypes.number.isRequired,
      amount_paid: PropTypes.number,
      remaining_balance: PropTypes.number,
      status: PropTypes.oneOf(['pending', 'partially_paid', 'completed', 'failed', 'cancelled']),
      due_date: PropTypes.string,
      payment: PropTypes.number,
    })
  ),
  paymentEvent: PropTypes.shape({
    id: PropTypes.number.isRequired,
    event_name: PropTypes.string.isRequired,
    description: PropTypes.string,
    amount: PropTypes.number,
    due_date: PropTypes.string,
  }).isRequired,
};

// Default props for optional values
BulkUpdateModal.defaultProps = {
  selectedRecords: [],
};

export default BulkUpdateModal;
