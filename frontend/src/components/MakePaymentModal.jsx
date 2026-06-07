import { useState, useEffect } from 'react';
import LoadingSpinner from './LoadingSpinner';
import { useToast } from '../context/ToastContext';
import paymentTransactionService from '../services/paymentTransactionService';
import { formatErrorMessage, extractFieldErrors } from '../utils/errorHandler';

/**
 * Modal component for creating payment transactions
 * @param {Object} props
 * @param {Object} props.payment - Payment record object with remaining_balance, total_amount_due, etc.
 * @param {boolean} props.isOpen - Whether the modal is open
 * @param {Function} props.onClose - Callback when modal is closed
 * @param {Function} props.onSuccess - Callback when payment is successfully created
 */
function MakePaymentModal({ payment, isOpen, onClose, onSuccess }) {
  const { showSuccess, showError } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    amount_paid: '',
    payment_method: 'cash',
    payment_date: '',
    reference_number: '',
    remarks: '',
  });

  // Validation and UI state
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const paymentMethodOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' },
    { value: 'online_payment', label: 'Online Payment' },
    { value: 'check', label: 'Check' },
  ];

  // Initialize form when modal opens or payment changes
  useEffect(() => {
    if (isOpen && payment) {
      const today = new Date().toISOString().split('T')[0];
      setFormData({
        amount_paid: payment.remaining_balance || '',
        payment_method: 'cash',
        payment_date: today,
        reference_number: '',
        remarks: '',
      });
      setFormErrors({});
    }
  }, [isOpen, payment]);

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

    // Amount validation
    if (!formData.amount_paid) {
      errors.amount_paid = 'Amount is required';
    } else {
      const amount = parseFloat(formData.amount_paid);
      if (isNaN(amount) || amount <= 0) {
        errors.amount_paid = 'Amount must be a positive number';
      } else if (amount > 9999999.99) {
        errors.amount_paid = 'Amount cannot exceed 9,999,999.99';
      } else if (payment && amount > parseFloat(payment.remaining_balance) * 1.01) {
        // Allow 1% tolerance for overpayment
        errors.amount_paid = `Amount cannot exceed remaining balance (₱${parseFloat(payment.remaining_balance).toFixed(2)})`;
      }
    }

    // Payment date validation
    if (!formData.payment_date) {
      errors.payment_date = 'Payment date is required';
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
        errors.payment_date = 'Payment date cannot be more than 10 years in the past';
      }
    }

    // Payment method validation
    if (!formData.payment_method) {
      errors.payment_method = 'Payment method is required';
    }

    // Remarks validation (optional but with max length)
    if (formData.remarks && formData.remarks.length > 500) {
      errors.remarks = 'Remarks cannot exceed 500 characters';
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
        payment: payment.id,
        amount_paid: parseFloat(formData.amount_paid),
        payment_date: formData.payment_date,
        payment_method: formData.payment_method,
        reference_number: formData.reference_number.trim() || undefined,
        remarks: formData.remarks.trim() || undefined,
      };

      await paymentTransactionService.createTransaction(payload);
      showSuccess('Payment transaction created successfully');
      
      // Call success callback to refresh payment data
      if (onSuccess) {
        onSuccess();
      }
      
      // Close modal
      onClose();
    } catch (err) {
      console.error('Error creating payment transaction:', err);
      const fieldErrors = extractFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
      } else {
        const errorMessage = formatErrorMessage(err);
        showError(errorMessage);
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

  if (!isOpen || !payment) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-slide-in">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-jpcs-blue-100 p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-jpcs-blue rounded-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <h2 id="modal-title" className="text-2xl font-bold text-jpcs-gray-dark">
                  Make Payment
                </h2>
                <p className="text-sm text-jpcs-gray mt-1">
                  {payment.student_name} • {payment.payment_event_name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="p-2 text-jpcs-gray hover:text-jpcs-gray-dark hover:bg-jpcs-gray-50 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Close modal"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Payment Summary */}
          <div className="mt-4 p-4 bg-jpcs-blue-50 rounded-xl border border-jpcs-blue-100">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xs text-jpcs-gray mb-1">Total Due</p>
                <p className="text-lg font-bold text-jpcs-gray-dark">
                  ₱{parseFloat(payment.total_amount_due).toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-jpcs-gray mb-1">Amount Paid</p>
                <p className="text-lg font-bold text-green-600">
                  ₱{parseFloat(payment.amount_paid).toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-jpcs-gray mb-1">Remaining Balance</p>
                <p className="text-lg font-bold text-jpcs-blue">
                  ₱{parseFloat(payment.remaining_balance).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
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

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-jpcs-blue-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-6 py-3 border-2 border-jpcs-gray-200 text-jpcs-gray-dark rounded-xl hover:bg-jpcs-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all"
              aria-label="Cancel"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed flex items-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all"
              aria-label="Submit payment"
            >
              {isSubmitting && <LoadingSpinner size="sm" />}
              {isSubmitting ? 'Processing...' : 'Submit Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default MakePaymentModal;
