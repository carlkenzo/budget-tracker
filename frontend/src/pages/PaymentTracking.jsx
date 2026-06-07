import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import paymentService from '../services/paymentService';
import PaymentList from '../components/PaymentList';
import PaymentFilters from '../components/PaymentFilters';
import MakePaymentModal from '../components/MakePaymentModal';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage, extractFieldErrors } from '../utils/errorHandler';

function PaymentTracking() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  
  // Filter state - consolidated into single object
  const [filters, setFilters] = useState({
    payment_event: '',
    student: '',
    status: '',
    year_level: '',
  });

  const [currentPage, setCurrentPage] = useState(1);
  const paymentsPerPage = 10;
  const { showSuccess, showError } = useToast();

  useEffect(() => {
    fetchPayments();
  }, [filters]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Build filter object with only non-empty values
      const activeFilters = {};
      if (filters.payment_event) activeFilters.payment_event = filters.payment_event;
      if (filters.student) activeFilters.student = filters.student;
      if (filters.status) activeFilters.status = filters.status;
      if (filters.year_level) activeFilters.year_level = filters.year_level;

      const paymentsData = await paymentService.getAllPayments(activeFilters);
      setPayments(Array.isArray(paymentsData) ? paymentsData : []);
      setCurrentPage(1); // Reset to first page when filtering
    } catch (err) {
      console.error('Error fetching payments:', err);
      const errorMessage = formatErrorMessage(err);
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleMakePayment = (payment) => {
    setSelectedPayment(payment);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    // Refresh payment data after successful transaction
    fetchPayments();
    setShowPaymentModal(false);
    setSelectedPayment(null);
  };

  const handleCloseModal = () => {
    setShowPaymentModal(false);
    setSelectedPayment(null);
  };

  const handleViewDetails = (payment) => {
    navigate(`/payments/${payment.id}`);
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  const handleClearFilters = () => {
    setFilters({
      payment_event: '',
      student: '',
      status: '',
      year_level: '',
    });
  };

  // Pagination logic
  const indexOfLastPayment = currentPage * paymentsPerPage;
  const indexOfFirstPayment = indexOfLastPayment - paymentsPerPage;
  const currentPayments = payments.slice(indexOfFirstPayment, indexOfLastPayment);
  const totalPages = Math.ceil(payments.length / paymentsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading payments..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-4xl font-bold text-jpcs-gray-dark">Payment Tracking</h1>
          <p className="text-jpcs-gray mt-1">Monitor and manage student payment transactions</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Filters */}
      <PaymentFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
      />

      {/* Payments List */}
      <div className="bg-white rounded-lg shadow">
        <PaymentList
          payments={currentPayments}
          onMakePayment={handleMakePayment}
          onViewDetails={handleViewDetails}
        />
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-1 rounded border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Previous
          </button>
          {[...Array(totalPages)].map((_, index) => (
            <button
              key={index + 1}
              onClick={() => handlePageChange(index + 1)}
              className={`px-3 py-1 rounded border ${
                currentPage === index + 1
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-gray-300 hover:bg-gray-50'
              }`}
            >
              {index + 1}
            </button>
          ))}
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-3 py-1 rounded border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Next
          </button>
        </div>
      )}

      {/* Make Payment Modal */}
      {showPaymentModal && selectedPayment && (
        <MakePaymentModal
          payment={selectedPayment}
          isOpen={showPaymentModal}
          onClose={handleCloseModal}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}

export default PaymentTracking;
