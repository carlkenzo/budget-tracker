import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import paymentEventService from '../services/paymentEventService';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import UpdatePaymentModal from '../components/UpdatePaymentModal';
import BulkUpdateModal from '../components/BulkUpdateModal';
import ExportDropdown from '../components/ExportDropdown';
import ErrorBoundary from '../components/ErrorBoundary';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage } from '../utils/errorHandler';

function PaymentEventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();

  // Data state
  const [paymentEvent, setPaymentEvent] = useState(null);
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshSuccess, setRefreshSuccess] = useState(false);
  const [error, setError] = useState(null);

  // Filter state
  const [statusFilter, setStatusFilter] = useState('');
  const [yearLevelFilter, setYearLevelFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Delete confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Update payment modal state
  const [showUpdatePaymentModal, setShowUpdatePaymentModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Bulk selection state
  const [selectedRecords, setSelectedRecords] = useState([]);
  const [showBulkUpdateModal, setShowBulkUpdateModal] = useState(false);

  // Load data on mount
  useEffect(() => {
    fetchPaymentEventData();
  }, [id]);

  // Reload records when filter changes
  useEffect(() => {
    if (paymentEvent) {
      fetchRecords();
    }
  }, [statusFilter]);

  const fetchPaymentEventData = async () => {
    try {
      console.log('[PaymentEventDetail] Initial data fetch started');
      setLoading(true);
      setError(null);

      // Fetch event details, summary, and records in parallel
      // Initial load should fetch all records (no filter)
      const [eventData, summaryData, recordsData] = await Promise.all([
        paymentEventService.fetchPaymentEventDetails(id),
        paymentEventService.fetchPaymentEventSummary(id),
        paymentEventService.fetchPaymentEventRecords(id, {}),
      ]);

      console.log('[PaymentEventDetail] Initial data fetched successfully');
      console.log('[PaymentEventDetail] Records count:', Array.isArray(recordsData) ? recordsData.length : 0);

      setPaymentEvent(eventData);
      setSummary(summaryData);
      setRecords(Array.isArray(recordsData) ? recordsData : []);
    } catch (err) {
      console.error('[PaymentEventDetail] Error fetching payment event data:', err);
      console.error('[PaymentEventDetail] Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status
      });
      const errorMessage = formatErrorMessage(err);
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecords = async () => {
    try {
      console.log('[PaymentEventDetail] Fetching records with filter:', { statusFilter });
      
      // Build filter params - only include status if it has a value
      const params = statusFilter ? { status: statusFilter } : {};
      console.log('[PaymentEventDetail] API params:', params);
      
      const recordsData = await paymentEventService.fetchPaymentEventRecords(id, params);
      
      console.log('[PaymentEventDetail] Records fetched:', {
        count: Array.isArray(recordsData) ? recordsData.length : 0,
        isArray: Array.isArray(recordsData)
      });
      
      // Ensure we always set an array, even if API returns null/undefined
      setRecords(Array.isArray(recordsData) ? recordsData : []);
    } catch (err) {
      console.error('[PaymentEventDetail] Error fetching records:', err);
      console.error('[PaymentEventDetail] Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status
      });
      showError('Failed to load payment records');
      // Set empty array on error to prevent "undefined" issues
      setRecords([]);
    }
  };

  const refreshData = async () => {
    try {
      console.log('[PaymentEventDetail] Starting data refresh');
      console.log('[PaymentEventDetail] Current filter state:', { statusFilter });
      
      setRefreshing(true);
      
      // Save current scroll position
      const scrollPosition = window.scrollY;
      
      // Build filter params
      const filterParams = statusFilter ? { status: statusFilter } : {};
      console.log('[PaymentEventDetail] Fetching data with params:', filterParams);
      
      // Fetch updated data in parallel using Promise.all
      const [summaryData, recordsData] = await Promise.all([
        paymentEventService.fetchPaymentEventSummary(id),
        paymentEventService.fetchPaymentEventRecords(id, filterParams),
      ]);

      console.log('[PaymentEventDetail] Data fetched successfully');
      console.log('[PaymentEventDetail] Summary data:', summaryData);
      console.log('[PaymentEventDetail] Records count:', Array.isArray(recordsData) ? recordsData.length : 0);

      // Update state with fetched data
      setSummary(summaryData);
      setRecords(Array.isArray(recordsData) ? recordsData : []);
      
      // Restore scroll position
      setTimeout(() => {
        window.scrollTo(0, scrollPosition);
      }, 0);
      
      console.log('[PaymentEventDetail] Data refresh completed successfully');
      
      // Show success indicator briefly
      setRefreshSuccess(true);
      setTimeout(() => {
        setRefreshSuccess(false);
      }, 2000);
    } catch (err) {
      console.error('[PaymentEventDetail] Error refreshing data:', err);
      console.error('[PaymentEventDetail] Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        stack: err.stack
      });
      showError('Failed to refresh data. Please try again.');
    } finally {
      setRefreshing(false);
      console.log('[PaymentEventDetail] Refresh state cleared');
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

  const getApplicationModeLabel = (mode) => {
    return mode === 'students' ? 'Specific Students' : 'Year Levels';
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'partially_paid':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status) => {
    if (status === 'partially_paid') {
      return 'Partially Paid';
    }
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const handleEdit = () => {
    navigate(`/payment-events/${id}/edit`);
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await paymentEventService.deletePaymentEvent(id);
      showSuccess('Payment event deleted successfully');
      navigate('/payment-events');
    } catch (err) {
      console.error('Error deleting payment event:', err);
      const errorMessage = formatErrorMessage(err);
      showError(errorMessage);
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
  };

  const handleBackToList = () => {
    navigate('/payment-events');
  };

  const handleUpdatePaymentClick = (record) => {
    setSelectedRecord(record);
    setShowUpdatePaymentModal(true);
  };

  const handleUpdatePaymentSuccess = async () => {
    try {
      console.log('[PaymentEventDetail] handleUpdatePaymentSuccess called');
      
      // Refresh data after successful update and wait for it to complete
      console.log('[PaymentEventDetail] Calling refreshData()');
      await refreshData();
      console.log('[PaymentEventDetail] refreshData() completed successfully');
      
      // Clear selected record state after refresh
      setSelectedRecord(null);
      
      // Close modal after refresh completes
      setShowUpdatePaymentModal(false);
    } catch (err) {
      console.error('[PaymentEventDetail] Error in handleUpdatePaymentSuccess:', err);
      console.error('[PaymentEventDetail] Error stack:', err.stack);
      showError('Payment updated but failed to refresh data. Please refresh the page.');
      
      // Still close modal and clear state even if refresh fails
      setSelectedRecord(null);
      setShowUpdatePaymentModal(false);
    }
  };

  const handleUpdatePaymentClose = () => {
    setShowUpdatePaymentModal(false);
    setSelectedRecord(null);
  };

  // Filter records based on search query and year level filter
  const filteredRecords = records.filter((record) => {
    // Year level filter
    if (yearLevelFilter && record.student_data?.year_level !== yearLevelFilter) {
      return false;
    }
    
    // Search filter (by name or student ID)
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const fullName = (record.student_data?.full_name || '').toLowerCase();
      const studentId = (record.student_data?.student_id || '').toLowerCase();
      if (!fullName.includes(query) && !studentId.includes(query)) {
        return false;
      }
    }
    
    return true;
  });

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedRecords(filteredRecords.map(r => r.id));
    } else {
      setSelectedRecords([]);
    }
  };

  const handleSelectRecord = (recordId) => {
    setSelectedRecords(prev => {
      if (prev.includes(recordId)) {
        return prev.filter(id => id !== recordId);
      } else {
        return [...prev, recordId];
      }
    });
  };

  const handleBulkUpdateClick = () => {
    setShowBulkUpdateModal(true);
  };

  const handleBulkUpdateSuccess = async (updatedCount) => {
    try {
      console.log('[PaymentEventDetail] handleBulkUpdateSuccess called with count:', updatedCount);
      
      // Refresh data after successful bulk update and wait for it to complete
      console.log('[PaymentEventDetail] Calling refreshData() after bulk update');
      await refreshData();
      console.log('[PaymentEventDetail] refreshData() completed successfully after bulk update');
      
      // Clear selected records array after refresh
      setSelectedRecords([]);
      
      // Close modal only after refresh completes
      setShowBulkUpdateModal(false);
      
      // Show success message if we have updated records
      if (updatedCount > 0) {
        showSuccess(`Bulk update complete. ${updatedCount} record${updatedCount !== 1 ? 's' : ''} updated and data refreshed.`);
      }
    } catch (err) {
      console.error('[PaymentEventDetail] Error in handleBulkUpdateSuccess:', err);
      console.error('[PaymentEventDetail] Error stack:', err.stack);
      showError('Bulk update completed but failed to refresh data. Please refresh the page.');
      
      // Still close modal and clear state even if refresh fails
      setSelectedRecords([]);
      setShowBulkUpdateModal(false);
    }
  };

  const handleBulkUpdateClose = () => {
    setShowBulkUpdateModal(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <LoadingSpinner size="lg" />
        <p className="text-jpcs-gray mt-4">Loading payment event details...</p>
      </div>
    );
  }

  if (error || !paymentEvent) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={handleBackToList}
            className="p-2 hover:bg-jpcs-blue-50 rounded-lg transition-all"
          >
            <svg className="w-6 h-6 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-4xl font-bold text-jpcs-gray-dark">Payment Event Details</h1>
            <p className="text-jpcs-gray mt-1">View payment event information and affected students</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-tech p-8 border border-red-200">
          <div className="flex items-center gap-3 text-red-600">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <h3 className="font-semibold">Error Loading Payment Event</h3>
              <p className="text-sm">{error || 'Payment event not found'}</p>
            </div>
          </div>
          <button
            onClick={fetchPaymentEventData}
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
      {/* Refreshing Indicator */}
      {refreshing && (
        <div className="fixed top-4 right-4 z-50 bg-jpcs-blue text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 animate-fade-in">
          <LoadingSpinner size="sm" />
          <span className="font-semibold">Refreshing data...</span>
        </div>
      )}

      {/* Success Indicator */}
      {refreshSuccess && !refreshing && (
        <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 animate-fade-in">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span className="font-semibold">Data refreshed successfully</span>
        </div>
      )}

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBackToList}
              className="p-2 hover:bg-jpcs-blue-50 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-1"
              aria-label="Back to payment events list"
            >
              <svg className="w-6 h-6 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-jpcs-gray-dark">Payment Event Details</h1>
              <p className="text-sm sm:text-base text-jpcs-gray mt-1">View payment event information and affected students</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <ExportDropdown
              paymentEventId={id}
              currentFilter={statusFilter}
              recordCount={records.length}
              disabled={refreshing}
            />
            <button
              onClick={handleEdit}
              disabled={refreshing}
              className="flex-1 sm:flex-none px-4 sm:px-6 py-2 sm:py-3 bg-jpcs-blue text-white rounded-xl hover:bg-jpcs-blue-dark flex items-center justify-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-jpcs-blue"
              aria-label="Edit payment event"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              <span className="hidden sm:inline">Edit Event</span>
              <span className="sm:hidden">Edit</span>
            </button>
            <button
              onClick={handleDeleteClick}
              disabled={refreshing}
              className="flex-1 sm:flex-none px-4 sm:px-6 py-2 sm:py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 flex items-center justify-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-red-600"
              aria-label="Delete payment event"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span className="hidden sm:inline">Delete Event</span>
              <span className="sm:hidden">Delete</span>
            </button>
          </div>
        </div>

        {/* Event Information Card */}
        <div className="bg-white rounded-2xl shadow-tech p-8 border border-jpcs-blue-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-jpcs-blue rounded-xl">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-jpcs-gray-dark">Event Information</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Event Name</label>
              <p className="text-lg text-jpcs-gray-dark">{paymentEvent.event_name}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Amount</label>
              <p className="text-lg font-bold text-jpcs-blue">{formatAmount(paymentEvent.amount)}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Academic Year</label>
              <p className="text-lg text-jpcs-gray-dark">{paymentEvent.academic_year}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Due Date</label>
              <p className="text-lg text-jpcs-gray-dark">{formatDate(paymentEvent.due_date)}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Application Mode</label>
              <span className="inline-block px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue border border-jpcs-blue-200 rounded-lg text-sm font-semibold">
                {getApplicationModeLabel(paymentEvent.application_mode)}
              </span>
            </div>

            {paymentEvent.application_mode === 'year_levels' && paymentEvent.target_year_levels && (
              <div>
                <label className="block text-sm font-semibold text-jpcs-gray mb-1">Target Year Levels</label>
                <div className="flex flex-wrap gap-2">
                  {paymentEvent.target_year_levels.map((level) => (
                    <span
                      key={level}
                      className="px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue border border-jpcs-blue-200 rounded-lg text-sm font-semibold"
                    >
                      {level}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {paymentEvent.description && (
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-jpcs-gray mb-1">Description</label>
                <p className="text-lg text-jpcs-gray-dark">{paymentEvent.description}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Created By</label>
              <p className="text-lg text-jpcs-gray-dark">
                {paymentEvent.created_by ? paymentEvent.created_by.username : 'Unknown'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-jpcs-gray mb-1">Created At</label>
              <p className="text-lg text-jpcs-gray-dark">{formatDateTime(paymentEvent.created_at)}</p>
            </div>

            {paymentEvent.updated_at && paymentEvent.updated_at !== paymentEvent.created_at && (
              <div>
                <label className="block text-sm font-semibold text-jpcs-gray mb-1">Last Updated</label>
                <p className="text-lg text-jpcs-gray-dark">{formatDateTime(paymentEvent.updated_at)}</p>
              </div>
            )}
          </div>
        </div>

        {/* Financial Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6" role="region" aria-label="Financial Summary">
            <div className="bg-white rounded-2xl shadow-tech p-6 border border-jpcs-blue-100 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Total Amount Due</p>
                  <p className="text-2xl font-bold text-jpcs-gray-dark" aria-label={`Total amount due: ${formatAmount(summary.total_amount_due || 0)}`}>
                    {formatAmount(summary.total_amount_due || 0)}
                  </p>
                </div>
                <div className="p-3 bg-jpcs-blue-50 rounded-xl">
                  <svg className="w-8 h-8 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-tech p-6 border border-green-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Total Collected</p>
                  <p className="text-2xl font-bold text-green-600" aria-label={`Total collected: ${formatAmount(summary.total_amount_collected || 0)}`}>
                    {formatAmount(summary.total_amount_collected || 0)}
                  </p>
                </div>
                <div className="p-3 bg-green-50 rounded-xl">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-tech p-6 border border-orange-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Total Outstanding</p>
                  <p className="text-2xl font-bold text-orange-600" aria-label={`Total outstanding: ${formatAmount(summary.total_outstanding || 0)}`}>
                    {formatAmount(summary.total_outstanding || 0)}
                  </p>
                </div>
                <div className="p-3 bg-orange-50 rounded-xl">
                  <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-tech p-6 border border-jpcs-cyan-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Collection Rate</p>
                  <p className="text-2xl font-bold text-jpcs-cyan-dark" aria-label={`Collection rate: ${(summary.collection_rate || 0).toFixed(1)}%`}>
                    {(summary.collection_rate || 0).toFixed(1)}%
                  </p>
                </div>
                <div className="p-3 bg-jpcs-cyan-50 rounded-xl">
                  <svg className="w-8 h-8 text-jpcs-cyan-dark" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Status Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" role="region" aria-label="Payment Status Summary">
            <div className="bg-white rounded-2xl shadow-tech p-6 border border-jpcs-blue-100 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Total Students</p>
                  <p className="text-3xl font-bold text-jpcs-gray-dark" aria-label={`${summary.total_students || 0} total students`}>
                    {summary.total_students || 0}
                  </p>
                </div>
                <div className="p-3 bg-jpcs-blue-50 rounded-xl">
                  <svg className="w-8 h-8 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-tech p-6 border border-yellow-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Pending</p>
                  <p className="text-3xl font-bold text-yellow-600" aria-label={`${summary.pending_count || 0} pending payments`}>
                    {summary.pending_count || 0}
                  </p>
                </div>
                <div className="p-3 bg-yellow-50 rounded-xl">
                  <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-tech p-6 border border-orange-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Partially Paid</p>
                  <p className="text-3xl font-bold text-orange-600" aria-label={`${summary.partially_paid_count || 0} partially paid payments`}>
                    {summary.partially_paid_count || 0}
                  </p>
                </div>
                <div className="p-3 bg-orange-50 rounded-xl">
                  <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-tech p-6 border border-green-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Completed</p>
                  <p className="text-3xl font-bold text-green-600" aria-label={`${summary.completed_count || 0} completed payments`}>
                    {summary.completed_count || 0}
                  </p>
                </div>
                <div className="p-3 bg-green-50 rounded-xl">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-tech p-6 border border-red-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-jpcs-gray mb-1">Failed</p>
                  <p className="text-3xl font-bold text-red-600" aria-label={`${summary.failed_count || 0} failed payments`}>
                    {summary.failed_count || 0}
                  </p>
                </div>
                <div className="p-3 bg-red-50 rounded-xl">
                  <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Affected Students List */}
        <div className="bg-white rounded-2xl shadow-tech border border-jpcs-blue-100">
          <div className="p-6 border-b border-jpcs-blue-100">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-jpcs-blue rounded-xl">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-jpcs-gray-dark">Affected Students</h2>
                    <p className="text-sm text-jpcs-gray">Payment records for this event</p>
                  </div>
                </div>
              </div>

              {/* Search and Filters Row */}
              <div className="flex flex-col sm:flex-row gap-3">
                {/* Search Input */}
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name or student ID..."
                    className="w-full pl-10 pr-4 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Year Level Filter */}
                <select
                  value={yearLevelFilter}
                  onChange={(e) => setYearLevelFilter(e.target.value)}
                  className="px-4 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                >
                  <option value="">All Year Levels</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="partially_paid">Partially Paid</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bulk Actions Toolbar */}
          {selectedRecords.length > 0 && (
            <div className="px-6 py-4 bg-jpcs-blue-50 border-b border-jpcs-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-jpcs-gray-dark">
                    {selectedRecords.length} record{selectedRecords.length !== 1 ? 's' : ''} selected
                  </span>
                  <button
                    onClick={() => setSelectedRecords([])}
                    className="text-sm text-jpcs-blue hover:text-jpcs-blue-dark font-semibold"
                  >
                    Clear selection
                  </button>
                </div>
                <button
                  onClick={handleBulkUpdateClick}
                  disabled={refreshing}
                  className="px-4 py-2 bg-jpcs-blue text-white rounded-lg hover:bg-jpcs-blue-dark transition-all flex items-center gap-2 font-semibold focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-jpcs-blue"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Bulk Update
                </button>
              </div>
            </div>
          )}

          {/* Records Table */}
          {filteredRecords.length === 0 ? (
            <div className="p-12 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-jpcs-blue-50 rounded-full mb-4">
                <svg className="w-8 h-8 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-jpcs-gray-dark mb-2">No Records Found</h3>
              <p className="text-jpcs-gray">
                {(statusFilter || yearLevelFilter || searchQuery) ? 'No students match the selected filters' : 'No students are affected by this payment event'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200" role="table" aria-label="Payment Event Records">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left" role="columnheader">
                      <input
                        type="checkbox"
                        checked={selectedRecords.length === filteredRecords.length && filteredRecords.length > 0}
                        onChange={handleSelectAll}
                        className="w-4 h-4 text-jpcs-blue border-gray-300 rounded focus:ring-jpcs-blue focus:ring-2"
                        aria-label="Select all records"
                      />
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Student ID
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Full Name
                    </th>
                    <th className="hidden md:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Year Level
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Amount Due
                    </th>
                    <th className="hidden lg:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Amount Paid
                    </th>
                    <th className="hidden lg:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Balance
                    </th>
                    <th className="hidden sm:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Due Date
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Status
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-jpcs-blue-50 transition-colors" role="row">
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap" role="cell">
                        <input
                          type="checkbox"
                          checked={selectedRecords.includes(record.id)}
                          onChange={() => handleSelectRecord(record.id)}
                          className="w-4 h-4 text-jpcs-blue border-gray-300 rounded focus:ring-jpcs-blue focus:ring-2"
                          aria-label={`Select ${record.student_data?.full_name}`}
                        />
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-semibold text-jpcs-gray-dark" role="cell">
                        {record.student_data?.student_id || 'N/A'}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-sm text-jpcs-gray-dark" role="cell">
                        <div className="max-w-xs truncate" title={record.student_data?.full_name}>
                          {record.student_data?.full_name || 'Unknown'}
                        </div>
                      </td>
                      <td className="hidden md:table-cell px-4 sm:px-6 py-4 whitespace-nowrap text-sm" role="cell">
                        <span className="px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue border border-jpcs-blue-200 rounded-full text-xs font-semibold">
                          {record.student_data?.year_level || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-semibold text-jpcs-cyan-dark" role="cell">
                        {formatAmount(record.amount)}
                      </td>
                      <td className="hidden lg:table-cell px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600" role="cell">
                        {formatAmount(record.amount_paid || 0)}
                      </td>
                      <td className="hidden lg:table-cell px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-semibold text-orange-600" role="cell">
                        {formatAmount(record.remaining_balance || record.amount)}
                      </td>
                      <td className="hidden sm:table-cell px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-jpcs-gray" role="cell">
                        {formatDate(record.due_date)}
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm" role="cell">
                        <span 
                          className={`px-3 py-1 border rounded-full text-xs font-semibold ${getStatusBadgeClass(record.status)}`}
                          aria-label={`Status: ${getStatusLabel(record.status)}`}
                        >
                          {getStatusLabel(record.status)}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm" role="cell">
                        <button
                          onClick={() => handleUpdatePaymentClick(record)}
                          disabled={refreshing}
                          className="inline-flex items-center gap-2 px-3 py-2 bg-jpcs-blue text-white rounded-lg hover:bg-jpcs-blue-dark transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-jpcs-blue"
                          aria-label={`Update payment for ${record.student_data?.full_name}`}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="hidden sm:inline">Update Payment</span>
                          <span className="sm:hidden">Update</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Payment Event"
        message={`Are you sure you want to delete "${paymentEvent.event_name}"?`}
        confirmText="Delete Event"
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
      >
        <div className="bg-jpcs-blue-50 border border-jpcs-blue-200 rounded-lg p-3 mb-4">
          <div className="flex items-center gap-2 text-sm text-jpcs-gray-dark">
            <svg className="w-5 h-5 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <span>
              <span className="font-semibold">{paymentEvent.affected_students_count || 0}</span> student{paymentEvent.affected_students_count !== 1 ? 's' : ''} will be affected
            </span>
          </div>
        </div>
        <p className="text-sm text-red-600">
          This action cannot be undone. All associated payment records will be deleted.
        </p>
      </ConfirmDialog>

      {/* Update Payment Modal */}
      {showUpdatePaymentModal && selectedRecord && (
        <ErrorBoundary>
          <UpdatePaymentModal
            isOpen={showUpdatePaymentModal}
            onClose={handleUpdatePaymentClose}
            onSuccess={handleUpdatePaymentSuccess}
            record={selectedRecord}
            paymentEvent={paymentEvent}
          />
        </ErrorBoundary>
      )}

      {/* Bulk Update Modal */}
      {showBulkUpdateModal && (
        <ErrorBoundary>
          <BulkUpdateModal
            isOpen={showBulkUpdateModal}
            onClose={handleBulkUpdateClose}
            onSuccess={handleBulkUpdateSuccess}
            selectedRecords={records.filter(r => selectedRecords.includes(r.id))}
            paymentEvent={paymentEvent}
          />
        </ErrorBoundary>
      )}
    </>
  );
}

export default PaymentEventDetail;
