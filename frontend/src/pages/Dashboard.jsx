import { useState, useEffect } from 'react';
import studentService from '../services/studentService';
import paymentService from '../services/paymentService';
import paymentTransactionService from '../services/paymentTransactionService';
import dashboardService from '../services/dashboardService';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage } from '../utils/errorHandler';

function Dashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalPayments: 0,
  });
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const { showError, showSuccess } = useToast();

  useEffect(() => {
    fetchDashboardData();
    
    // Set up visibility change listener to refresh when user returns to tab
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchDashboardData();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Cleanup listener on unmount
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch students count
      const studentsData = await studentService.getAllStudents();
      const totalStudents = Array.isArray(studentsData) ? studentsData.length : 0;

      // Fetch payment transactions data
      const transactionsData = await paymentTransactionService.getAllTransactions();
      const transactions = Array.isArray(transactionsData) ? transactionsData : [];

      // Calculate total payments sum (sum of all transaction amounts)
      const totalPayments = transactions.reduce((sum, transaction) => {
        const amountPaid = parseFloat(transaction.amount_paid) || 0;
        return sum + amountPaid;
      }, 0);

      // Get recent transactions (last 5) with defensive checks
      const sortedTransactions = [...transactions]
        .filter(transaction => transaction && transaction.payment_date) // Filter out invalid transactions
        .sort((a, b) => {
          const dateA = new Date(a.payment_date);
          const dateB = new Date(b.payment_date);
          return dateB - dateA;
        });
      const recent = sortedTransactions.slice(0, 5);

      setStats({
        totalStudents,
        totalPayments,
      });
      setRecentPayments(recent);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      const errorMessage = formatErrorMessage(err);
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    // Defensive check for amount
    const numAmount = parseFloat(amount) || 0;
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(numAmount);
  };

  const formatDate = (dateString) => {
    // Defensive check for date
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'N/A';
    }
  };

  const handleExportSummary = async () => {
    setIsExporting(true);
    try {
      const blob = await dashboardService.exportPaymentSummary();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const timestamp = new Date().toISOString().split('T')[0];
      link.download = `payment-summary-report-${timestamp}.csv`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      showSuccess('Payment summary exported successfully');
    } catch (err) {
      console.error('Error exporting payment summary:', err);
      showError(formatErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-red-600">{error}</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-jpcs-gray-dark">Dashboard</h1>
          <p className="text-jpcs-gray mt-1">Welcome back! Here's your financial overview.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportSummary}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 shadow-tech"
            aria-label="Export all students' payment summary to CSV"
            title="Export all students' payment summary to CSV"
          >
            {isExporting ? (
              <>
                <LoadingSpinner size="sm" />
                <span className="font-semibold">Exporting...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="font-semibold">Export Summary</span>
              </>
            )}
          </button>
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-jpcs-blue text-white rounded-xl hover:bg-jpcs-blue-dark disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 shadow-tech"
            aria-label="Refresh dashboard"
          >
            <svg 
              className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
              />
            </svg>
            <span className="font-semibold">Refresh</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Total Students Card */}
        <div className="bg-gradient-to-br from-jpcs-blue-dark to-jpcs-blue rounded-2xl shadow-tech p-6 text-white transform hover:scale-105 transition-transform duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-jpcs-blue-50 opacity-90">Total Students</p>
              <p className="text-4xl font-bold mt-3">
                {stats.totalStudents}
              </p>
              <p className="text-xs text-white opacity-75 mt-2">Enrolled this year</p>
            </div>
            <div className="bg-white bg-opacity-20 rounded-2xl p-4 backdrop-blur-sm">
              <svg
                className="w-10 h-10 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Total Payments Card */}
        <div className="bg-gradient-to-br from-jpcs-cyan-dark to-jpcs-cyan rounded-2xl shadow-tech p-6 text-white transform hover:scale-105 transition-transform duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white opacity-90">Total Payments Collected</p>
              <p className="text-4xl font-bold mt-3">
                {formatCurrency(stats.totalPayments)}
              </p>
              <p className="text-xs text-white opacity-75 mt-2">Total amount received</p>
            </div>
            <div className="bg-white bg-opacity-20 rounded-2xl p-4 backdrop-blur-sm">
              <svg
                className="w-10 h-10 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Payment Activity */}
      <div className="bg-white rounded-2xl shadow-tech overflow-hidden border border-jpcs-blue-100">
        <div className="px-6 py-5 border-b border-jpcs-blue-100 bg-gradient-to-r from-jpcs-blue-50 to-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-jpcs-blue rounded-lg">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-jpcs-gray-dark">
              Recent Payment Activity
            </h2>
          </div>
        </div>
        <div className="p-6">
          {recentPayments.length === 0 ? (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <p className="text-gray-500 font-medium">No payment activity yet.</p>
              <p className="text-sm text-gray-400 mt-1">Payments will appear here once recorded.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentPayments.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-5 bg-gradient-to-r from-jpcs-blue-50 to-white rounded-xl hover:from-jpcs-blue-100 hover:to-white border border-jpcs-blue-100 hover:border-jpcs-blue transition-all duration-200 hover:shadow-tech"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-jpcs-blue flex items-center justify-center text-white font-bold">
                        {(transaction.payment_details?.student_name || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-jpcs-gray-dark">
                          {transaction.payment_details?.student_name || 'Payment Transaction'}
                        </p>
                        <p className="text-sm text-jpcs-blue font-medium">
                          {transaction.payment_details?.payment_event_name || 'Unknown Event'}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-sm text-gray-600">
                            {transaction.payment_method}
                          </p>
                          <span className="text-xs text-gray-500">•</span>
                          <p className="text-sm text-gray-600">
                            {formatDate(transaction.payment_date)}
                          </p>
                        </div>
                        {transaction.reference_number && (
                          <p className="text-xs text-gray-500 mt-1">
                            Ref: {transaction.reference_number}
                          </p>
                        )}
                        {transaction.remarks && (
                          <p className="text-xs text-gray-500 mt-1 italic">
                            "{transaction.remarks}"
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <p className="text-2xl font-bold text-jpcs-cyan-dark">
                      {formatCurrency(transaction.amount_paid)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
