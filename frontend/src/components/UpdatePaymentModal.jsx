import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import LoadingSpinner from './LoadingSpinner';
import StatusBadge from './StatusBadge';
import { useToast } from '../context/ToastContext';
import paymentEventService from '../services/paymentEventService';
import paymentService from '../services/paymentService';
import { formatErrorMessage, extractFieldErrors, logApiError, logError, humanizeErrorMessage, getErrorGuidance } from '../utils/errorHandler';

/**
 * UpdatePaymentModal Component
 * 
 * Modal dialog for updating individual student payment records within a payment event.
 * Allows staff to record payments, view transaction history, and automatically calculates
 * remaining balance and status based on amount paid.
 * 
 * Features:
 * - Real-time balance calculation and status updates
 * - Transaction history display with collapsible section
 * - Form validation with inline error messages
 * - Auto-calculation of payment status (pending/partially_paid/completed)
 * - Support for multiple payment methods
 * - Reference number and remarks tracking
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether the modal is open
 * @param {Function} props.onClose - Callback when modal is closed
 * @param {Function} props.onSuccess - Callback when payment is successfully updated
 * @param {Object} props.record - PaymentEventRecord object with student and payment details
 * @param {Object} props.paymentEvent - PaymentEvent object with event details
 * 
 * @example
 * <UpdatePaymentModal
 *   isOpen={isModalOpen}
 *   onClose={() => setIsModalOpen(false)}
 *   onSuccess={() => refreshData()}
 *   record={selectedRecord}
 *   paymentEvent={paymentEvent}
 * />
 */
function UpdatePaymentModal({ isOpen, onClose, onSuccess, record, paymentEvent }) {
  const { showSuccess, showError } = useToast();

  // Early validation of required props
  if (!isOpen) return null;
  
  if (!record) {
    console.error('[UpdatePaymentModal] Missing required prop: record');
    return null;
  }
  
  if (!paymentEvent) {
    console.error('[UpdatePaymentModal] Missing required prop: paymentEvent');
    return null;
  }

  // Form state
  const [formData, setFormData] = useState({
    amount_paid: '',
    payment_date: '',
    payment_method: 'cash',
    reference_number: '',
    remarks: '',
  });

  // UI state
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTransactionHistory, setShowTransactionHistory] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);

  // Calculated values
  const [calculatedBalance, setCalculatedBalance] = useState(0);
  const [calculatedStatus, setCalculatedStatus] = useState('pending');

  const paymentMethodOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'check', label: 'Check' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'online_payment', label: 'Online Payment' },
    { value: 'other', label: 'Other' },
  ];

  // Initialize form when modal opens
  useEffect(() => {
    if (isOpen && record) {
      try {
        const today = new Date().toISOString().split('T')[0];
        const currentAmountPaid = parseFloat(record.amount_paid) || 0;
        const totalAmount = parseFloat(record.amount) || 0;
        const remainingBalance = totalAmount - currentAmountPaid;
        
        setFormData({
          amount_paid: remainingBalance > 0 ? remainingBalance.toFixed(2) : '',
          payment_date: today,
          payment_method: 'cash',
          reference_number: '',
          remarks: '',
        });
        setFormErrors({});
        setCalculatedBalance(remainingBalance);
        setCalculatedStatus(record.status || 'pending');
        
        // Fetch transactions if payment exists
        if (record.payment) {
          fetchTransactions();
        } else {
          setTransactions([]);
        }
      } catch (error) {
        logError('UpdatePaymentModal', 'Error initializing form', error);
        showError('Failed to initialize payment form');
      }
    }
  }, [isOpen, record]);

  // Fetch transaction history
  const fetchTransactions = async () => {
    // Defensive check for payment ID
    if (!record?.payment) {
      console.log('[UpdatePaymentModal] No payment ID found, skipping transaction fetch');
      setTransactions([]);
      return;
    }
    
    // Validate payment ID is a valid number
    const paymentId = parseInt(record.payment);
    if (isNaN(paymentId) || paymentId <= 0) {
      console.warn('[UpdatePaymentModal] Invalid payment ID:', record.payment);
      setTransactions([]);
      return;
    }

    setIsLoadingTransactions(true);
    try {
      console.log('[UpdatePaymentModal] Fetching transactions for payment ID:', paymentId);
      const data = await paymentService.getPaymentTransactions(paymentId);
      
      // Validate API response structure
      if (data === null || data === undefined) {
        console.warn('[UpdatePaymentModal] API returned null/undefined for transactions');
        setTransactions([]);
        return;
      }
      
      if (!Array.isArray(data)) {
        console.warn('[UpdatePaymentModal] Unexpected response format for transactions:', typeof data);
        console.warn('[UpdatePaymentModal] Response data:', data);
        setTransactions([]);
        return;
      }
      
      // Validate each transaction has required fields
      const validTransactions = data.filter(transaction => {
        if (!transaction || typeof transaction !== 'object') {
          console.warn('[UpdatePaymentModal] Invalid transaction object:', transaction);
          return false;
        }
        if (!transaction.id || transaction.amount_paid === undefined || transaction.amount_paid === null) {
          console.warn('[UpdatePaymentModal] Transaction missing required fields:', transaction);
          return false;
        }
        return true;
      });
      
      console.log('[UpdatePaymentModal] Transactions fetched successfully:', validTransactions.length, 'valid transactions');
      setTransactions(validTransactions);
    } catch (err) {
      logApiError('UpdatePaymentModal', 'Fetch transactions', err, {
        paymentId: record.payment,
        recordId: record.id,
        errorDetails: {
          status: err.response?.status,
          statusText: err.response?.statusText,
          method: err.config?.method,
          url: err.config?.url,
        },
      });
      setTransactions([]);
      // Don't show error toast for transaction fetch failure - it's not critical
      // User can still update payment without seeing transaction history
    } finally {
      setIsLoadingTransactions(false);
    }
  };

  // Calculate remaining balance and status when amount changes
  useEffect(() => {
    if (!record) return;

    try {
      const amountPaid = parseFloat(formData.amount_paid) || 0;
      const currentAmountPaid = parseFloat(record.amount_paid) || 0;
      const totalAmountDue = parseFloat(record.amount) || 0;
      
      // Calculate new total amount paid (existing + new payment)
      const newTotalPaid = currentAmountPaid + amountPaid;
      const newBalance = totalAmountDue - newTotalPaid;
      
      setCalculatedBalance(newBalance);

      // Determine status based on amount paid
      if (newTotalPaid === 0) {
        setCalculatedStatus('pending');
      } else if (newTotalPaid >= totalAmountDue) {
        setCalculatedStatus('completed');
      } else {
        setCalculatedStatus('partially_paid');
      }
    } catch (error) {
      logError('UpdatePaymentModal', 'Error calculating balance', error);
    }
  }, [formData.amount_paid, record]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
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

    // Amount validation - allow zero for cases like waivers or marking as paid
    if (formData.amount_paid === '' || formData.amount_paid === null || formData.amount_paid === undefined) {
      errors.amount_paid = 'Please enter the payment amount';
    } else {
      const amount = parseFloat(formData.amount_paid);
      if (isNaN(amount) || amount < 0) {
        errors.amount_paid = 'Please enter a valid amount (zero or greater)';
      } else if (amount > 9999999.99) {
        errors.amount_paid = 'Amount is too large. Maximum is ₱9,999,999.99';
      } else if (record) {
        const currentAmountPaid = parseFloat(record.amount_paid) || 0;
        const totalAmountDue = parseFloat(record.amount) || 0;
        const newTotalPaid = currentAmountPaid + amount;
        
        // Allow 1% tolerance for overpayment
        if (totalAmountDue > 0 && newTotalPaid > totalAmountDue * 1.01) {
          errors.amount_paid = `This payment would exceed the total amount due of ₱${totalAmountDue.toFixed(2)}`;
        }
      }
    }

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

    // Payment method validation
    if (!formData.payment_method) {
      errors.payment_method = 'Please select a payment method';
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

    setIsSubmitting(true);

    try {
      const payload = {
        amount_paid: parseFloat(formData.amount_paid),
        payment_date: formData.payment_date,
        payment_method: formData.payment_method,
        reference_number: formData.reference_number.trim() || undefined,
        remarks: formData.remarks.trim() || undefined,
      };

      // Validate record ID before making API call
      const recordId = parseInt(record.id);
      if (isNaN(recordId) || recordId <= 0) {
        console.error('[UpdatePaymentModal] Invalid record ID:', record.id);
        throw new Error('Invalid record ID');
      }
      
      console.log('[UpdatePaymentModal] Submitting payment update for record ID:', recordId);
      console.log('[UpdatePaymentModal] Request payload:', payload);
      console.log('[UpdatePaymentModal] API endpoint will be: /payment-event-records/' + recordId + '/update_payment/');

      const response = await paymentEventService.updatePaymentRecord(recordId, payload);
      
      // Validate API response structure
      if (!response || typeof response !== 'object') {
        console.error('[UpdatePaymentModal] Invalid API response format:', typeof response);
        console.error('[UpdatePaymentModal] Response:', response);
        throw new Error('Invalid response from server');
      }
      
      // Check for expected fields in response
      if (response.id === undefined) {
        console.warn('[UpdatePaymentModal] Response missing expected field: id');
        console.warn('[UpdatePaymentModal] Response data:', response);
      }
      
      console.log('[UpdatePaymentModal] Payment updated successfully');
      console.log('[UpdatePaymentModal] Response data:', response);
      
      showSuccess('Payment updated successfully');
      
      // Call success callback to refresh data and wait for it to complete
      if (onSuccess) {
        console.log('[UpdatePaymentModal] Calling onSuccess callback to refresh data');
        await onSuccess();
        console.log('[UpdatePaymentModal] onSuccess callback completed');
      }
      
      // Close modal only after onSuccess completes
      console.log('[UpdatePaymentModal] Closing modal');
      onClose();
    } catch (err) {
      logApiError('UpdatePaymentModal', 'Update payment', err, {
        recordId: record.id,
        studentId: record.student,
        paymentEventId: record.payment_event,
        payload: {
          amount_paid: parseFloat(formData.amount_paid),
          payment_date: formData.payment_date,
          payment_method: formData.payment_method,
        },
      });
      
      const fieldErrors = extractFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        console.log('[UpdatePaymentModal] Setting field errors:', fieldErrors);
        // Humanize field error messages
        const humanizedErrors = {};
        Object.keys(fieldErrors).forEach(key => {
          humanizedErrors[key] = humanizeErrorMessage(fieldErrors[key]);
        });
        setFormErrors(humanizedErrors);
        showError('Please fix the errors in the form and try again.');
      } else {
        const guidance = getErrorGuidance(err);
        showError(guidance.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !isSubmitting) {
      onClose();
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatPaymentMethod = (method) => {
    const option = paymentMethodOptions.find(opt => opt.value === method);
    return option ? option.label : method;
  };

  // Defensive checks with fallback values
  const studentName = record?.student_data?.full_name || 'Unknown Student';
  const studentId = record?.student_data?.student_id || 'N/A';
  const eventName = paymentEvent?.event_name || 'Unknown Event';
  const currentAmountPaid = parseFloat(record?.amount_paid) || 0;
  const totalAmountDue = parseFloat(record?.amount) || 0;
  const remainingBalance = totalAmountDue - currentAmountPaid;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto animate-slide-in sm:rounded-2xl rounded-xl">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-jpcs-blue-100 p-4 sm:p-6 rounded-t-2xl sm:rounded-t-2xl rounded-t-xl z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="p-2 sm:p-3 bg-jpcs-blue rounded-lg sm:rounded-xl flex-shrink-0">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="modal-title" className="text-lg sm:text-2xl font-bold text-jpcs-gray-dark truncate">
                  Update Payment
                </h2>
                <p className="text-xs sm:text-sm text-jpcs-gray mt-1 truncate">
                  {studentName} • {studentId}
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

          {/* Payment Summary */}
          <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-jpcs-blue-50 rounded-xl border border-jpcs-blue-100 animate-slide-up">
            <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
              <div>
                <p className="text-xs text-jpcs-gray mb-1">Total Due</p>
                <p className="text-sm sm:text-lg font-bold text-jpcs-gray-dark break-words">
                  ₱{totalAmountDue.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-jpcs-gray mb-1">Already Paid</p>
                <p className="text-sm sm:text-lg font-bold text-green-600 break-words">
                  ₱{currentAmountPaid.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-jpcs-gray mb-1">Remaining</p>
                <p className="text-sm sm:text-lg font-bold text-jpcs-blue break-words">
                  ₱{remainingBalance.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Calculated Status Preview */}
          <div className="mt-3 sm:mt-4 p-3 bg-gradient-to-r from-jpcs-blue-50 to-white rounded-xl border border-jpcs-blue-100 animate-slide-up transition-all duration-300">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
              <div>
                <p className="text-xs text-jpcs-gray mb-1">New Status After Payment</p>
                <StatusBadge status={calculatedStatus} />
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-jpcs-gray mb-1">New Balance</p>
                <p className="text-base sm:text-lg font-bold text-jpcs-gray-dark break-words">
                  ₱{Math.max(0, calculatedBalance).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5" noValidate>
          {/* Amount Paid */}
          <div>
            <label htmlFor="amount_paid" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Amount to Pay *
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
                step="0.01"
                min="0"
                max="9999999.99"
                className="w-full pl-8 pr-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                placeholder="0.00"
                aria-required="true"
                aria-invalid={!!formErrors.amount_paid}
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
              className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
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
              className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
              aria-required="true"
              aria-invalid={!!formErrors.payment_method}
              aria-describedby={formErrors.payment_method ? "payment_method-error" : undefined}
            >
              {paymentMethodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {formErrors.payment_method && (
              <p id="payment_method-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formErrors.payment_method}
              </p>
            )}
          </div>

          {/* Reference Number */}
          <div>
            <label htmlFor="reference_number" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Reference Number
              <span className="text-jpcs-gray text-xs font-normal ml-2">(Optional)</span>
            </label>
            <input
              type="text"
              id="reference_number"
              name="reference_number"
              value={formData.reference_number}
              onChange={handleFormChange}
              maxLength="100"
              className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
              placeholder="e.g., TXN-2024-001"
              aria-describedby={formErrors.reference_number ? "reference_number-error" : undefined}
            />
            {formErrors.reference_number && (
              <p id="reference_number-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formErrors.reference_number}
              </p>
            )}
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
              rows="3"
              maxLength="500"
              className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all resize-none"
              placeholder="e.g., First installment payment"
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

          {/* Transaction History Section */}
          {record.payment && (
            <div className="border-t border-jpcs-blue-100 pt-5">
              <button
                type="button"
                onClick={() => setShowTransactionHistory(!showTransactionHistory)}
                className="flex items-center justify-between w-full text-left"
              >
                <h3 className="text-lg font-bold text-jpcs-gray-dark flex items-center gap-2">
                  <svg className="w-5 h-5 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Transaction History
                  {transactions.length > 0 && (
                    <span className="text-sm font-normal text-jpcs-gray">
                      ({transactions.length} transaction{transactions.length !== 1 ? 's' : ''})
                    </span>
                  )}
                </h3>
                <svg
                  className={`w-5 h-5 text-jpcs-gray transition-transform ${showTransactionHistory ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showTransactionHistory && (
                <div className="mt-4">
                  {isLoadingTransactions ? (
                    <div className="flex justify-center py-8">
                      <LoadingSpinner size="md" text="Loading transactions..." />
                    </div>
                  ) : transactions.length === 0 ? (
                    <div className="bg-jpcs-blue-50 border border-jpcs-blue-100 rounded-xl p-6 text-center">
                      <p className="text-jpcs-gray">No transactions recorded yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {transactions.map((transaction, index) => (
                        <div
                          key={transaction.id}
                          className="bg-jpcs-blue-50 border border-jpcs-blue-100 rounded-xl p-4"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="text-sm font-semibold text-jpcs-gray-dark">
                                ₱{parseFloat(transaction.amount_paid).toFixed(2)}
                              </p>
                              <p className="text-xs text-jpcs-gray">
                                {formatDate(transaction.payment_date)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-jpcs-gray">
                                {formatPaymentMethod(transaction.payment_method)}
                              </p>
                              {transaction.created_by_name && (
                                <p className="text-xs text-jpcs-gray">
                                  by {transaction.created_by_name}
                                </p>
                              )}
                            </div>
                          </div>
                          {transaction.reference_number && (
                            <p className="text-xs text-jpcs-gray mb-1">
                              Ref: {transaction.reference_number}
                            </p>
                          )}
                          {transaction.remarks && (
                            <p className="text-xs text-jpcs-gray italic">
                              {transaction.remarks}
                            </p>
                          )}
                        </div>
                      ))}
                      
                      {/* Running Total */}
                      <div className="bg-gradient-to-r from-jpcs-blue to-jpcs-blue-light text-white rounded-xl p-4">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-semibold">Total Paid (All Transactions)</p>
                          <p className="text-lg font-bold">
                            ₱{transactions.reduce((sum, t) => sum + parseFloat(t.amount_paid), 0).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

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
              disabled={isSubmitting}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all transform hover:scale-105 active:scale-95"
              aria-label="Submit payment"
            >
              {isSubmitting && <LoadingSpinner size="sm" />}
              {isSubmitting ? 'Processing...' : 'Update Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// PropTypes validation
UpdatePaymentModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired,
  record: PropTypes.shape({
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
  }).isRequired,
  paymentEvent: PropTypes.shape({
    id: PropTypes.number.isRequired,
    event_name: PropTypes.string.isRequired,
    description: PropTypes.string,
    amount: PropTypes.number,
    due_date: PropTypes.string,
  }).isRequired,
};

// Default props for optional values (none needed as all props are required)

export default UpdatePaymentModal;
