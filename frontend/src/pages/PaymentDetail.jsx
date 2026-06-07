import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import paymentService from '../services/paymentService';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import ProgressBar from '../components/ProgressBar';
import TransactionHistory from '../components/TransactionHistory';
import MakePaymentModal from '../components/MakePaymentModal';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage } from '../utils/errorHandler';

/**
 * PaymentDetail Component
 * 
 * Displays comprehensive payment information including:
 * - Payment event details
 * - Student information
 * - Financial summary (total due, paid, remaining)
 * - Large status badge and progress bar
 * - Transaction history (expandable/collapsible)
 * - "Make Payment" button for pending/partially paid records
 * 
 * @example
 * <Route path="/payments/:id" element={<PaymentDetail />} />
 */
function PaymentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();

  // Data state
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI state
  const [showTransactions, setShowTransactions] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Load payment data on mount
  useEffect(() => {
    fetchPaymentData();
  }, [id]);

  const fetchPaymentData = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await paymentService.getPayment(id);
      setPayment(data);
    } catch (err) {
      console.error('Error fetching payment data:', err);
      const errorMessage = formatErrorMessage(err);
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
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

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP',
    }).format(amount);
  };

  const handleBackToList = () => {
    navigate('/payments');
  };

  const handleMakePayment = () => {
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    // Refresh payment data after successful transaction
    fetchPaymentData();
  };

  const handleTransactionUpdate = () => {
    // Refresh payment data when transactions are updated/deleted
    fetchPaymentData();
  };

  const toggleTransactionHistory = () => {
    setShowTransactions(!showTransactions);
  };

  // Show "Make Payment" button only for pending or partially paid
  const canMakePayment = payment && (payment.status === 'pending' || payment.status === 'partially_paid');

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <LoadingSpinner size="lg" />
        <p className="text-jpcs-gray mt-4">Loading payment details...</p>
      </div>
    );
  }

  if (error || !payment) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={handleBackToList}
            className="p-2 hover:bg-jpcs-blue-50 rounded-lg transition-all"
            aria-label="Back to payments list"
          >
            <svg className="w-6 h-6 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-4xl font-bold text-jpcs-gray-dark">Payment Details</h1>
            <p className="text-jpcs-gray mt-1">View payment information and transaction history</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-tech p-8 border border-red-200">
          <div className="flex items-center gap-3 text-red-600">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <h3 className="font-semibold">Error Loading Payment</h3>
              <p className="text-sm">{error || 'Payment not found'}</p>
            </div>
          </div>
          <button
            onClick={fetchPaymentData}
            className="mt-4 px-4 py-2 bg-jpcs-blue text-white rounded-lg hover:bg-jpcs-blue-dark transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBackToList}
              className="p-2 hover:bg-jpcs-blue-50 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-1"
              aria-label="Back to payments list"
            >
              <svg className="w-6 h-6 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-jpcs-gray-dark">Payment Details</h1>
              <p className="text-sm sm:text-base text-jpcs-gray mt-1">View payment information and transaction history</p>
            </div>
          </div>

          {/* Make Payment Button */}
          {canMakePayment && (
            <button
              onClick={handleMakePayment}
              className="px-6 py-3 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light flex items-center justify-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-2"
              aria-label="Make a payment"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              Make Payment
            </button>
          )}
        </div>

        {/* Payment Event Information Card */}
        <div className="bg-white rounded-2xl shadow-tech p-8 border border-jpcs-blue-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-jpcs-blue rounded-xl">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-jpcs-gray-dark">Payment Event</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Event Name</label>
              <p className="text-lg text-jpcs-gray-dark">{payment.payment_event_name || 'N/A'}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Created At</label>
              <p className="text-lg text-jpcs-gray-dark">{formatDateTime(payment.created_at)}</p>
            </div>

            {payment.notes && (
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-jpcs-gray mb-1">Notes</label>
                <p className="text-lg text-jpcs-gray-dark">{payment.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Student Information Card */}
        <div className="bg-white rounded-2xl shadow-tech p-8 border border-jpcs-blue-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-jpcs-blue rounded-xl">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-jpcs-gray-dark">Student Information</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Student Name</label>
              <p className="text-lg text-jpcs-gray-dark">{payment.student_name || 'N/A'}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Student ID</label>
              <p className="text-lg text-jpcs-gray-dark">{payment.student_id || 'N/A'}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Year Level</label>
              <span className="inline-block px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue border border-jpcs-blue-200 rounded-lg text-sm font-semibold">
                {payment.student_year_level || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Financial Summary Card */}
        <div className="bg-gradient-to-br from-jpcs-blue-dark to-jpcs-blue rounded-2xl shadow-tech p-8 text-white">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-white bg-opacity-20 rounded-xl">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold">Financial Summary</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white bg-opacity-10 rounded-xl p-4">
              <p className="text-sm text-white text-opacity-80 mb-1">Total Amount Due</p>
              <p className="text-3xl font-bold">{formatAmount(payment.total_amount_due)}</p>
            </div>

            <div className="bg-white bg-opacity-10 rounded-xl p-4">
              <p className="text-sm text-white text-opacity-80 mb-1">Amount Paid</p>
              <p className="text-3xl font-bold text-green-300">{formatAmount(payment.amount_paid)}</p>
            </div>

            <div className="bg-white bg-opacity-10 rounded-xl p-4">
              <p className="text-sm text-white text-opacity-80 mb-1">Remaining Balance</p>
              <p className="text-3xl font-bold text-yellow-300">{formatAmount(payment.remaining_balance)}</p>
            </div>
          </div>

          {/* Status and Progress */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white text-opacity-80 mb-2">Payment Status</p>
                <div className="scale-125 origin-left">
                  <StatusBadge status={payment.status} />
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-white text-opacity-80 mb-2">Transactions</p>
                <p className="text-2xl font-bold">{payment.transaction_count || 0}</p>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-white text-opacity-80">Payment Progress</p>
                <p className="text-sm font-semibold">{payment.progress_percentage?.toFixed(1) || 0}%</p>
              </div>
              <ProgressBar 
                amountPaid={parseFloat(payment.amount_paid)} 
                totalDue={parseFloat(payment.total_amount_due)} 
              />
            </div>
          </div>
        </div>

        {/* Transaction History Section */}
        <div className="bg-white rounded-2xl shadow-tech border border-jpcs-blue-100">
          <div className="p-6 border-b border-jpcs-blue-100">
            <button
              onClick={toggleTransactionHistory}
              className="w-full flex items-center justify-between hover:bg-jpcs-blue-50 -m-6 p-6 rounded-t-2xl transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-inset"
              aria-expanded={showTransactions}
              aria-controls="transaction-history-content"
            >
              <div className="flex items-center gap-3">
                <div className="p-3 bg-jpcs-blue rounded-xl">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                  </svg>
                </div>
                <div className="text-left">
                  <h2 className="text-2xl font-bold text-jpcs-gray-dark">Transaction History</h2>
                  <p className="text-sm text-jpcs-gray">
                    {payment.transaction_count || 0} transaction{payment.transaction_count !== 1 ? 's' : ''} recorded
                  </p>
                </div>
              </div>
              <svg 
                className={`w-6 h-6 text-jpcs-gray transition-transform ${showTransactions ? 'rotate-180' : ''}`} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {showTransactions && (
            <div id="transaction-history-content" className="p-6">
              <TransactionHistory 
                paymentId={payment.id} 
                onUpdate={handleTransactionUpdate}
              />
            </div>
          )}
        </div>
      </div>

      {/* Make Payment Modal */}
      {showPaymentModal && (
        <MakePaymentModal
          payment={payment}
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </>
  );
}

export default PaymentDetail;
