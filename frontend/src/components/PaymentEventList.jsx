import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import paymentEventService from '../services/paymentEventService';
import LoadingSpinner from './LoadingSpinner';
import ConfirmDialog from './ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage } from '../utils/errorHandler';

function PaymentEventList() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();

  // Data state
  const [paymentEvents, setPaymentEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sorting state
  const [sortField, setSortField] = useState('created_at');
  const [sortDirection, setSortDirection] = useState('desc');

  // Filter and search state
  const [filters, setFilters] = useState({
    application_mode: '',
    academic_year: '',
    search: '',
  });

  // Available academic years (extracted from events)
  const [academicYears, setAcademicYears] = useState([]);

  // Delete confirmation state
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load payment events on mount
  useEffect(() => {
    fetchPaymentEvents();
  }, []);

  const fetchPaymentEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const ordering = sortDirection === 'desc' ? `-${sortField}` : sortField;
      
      // Build query parameters
      const params = { ordering };
      if (filters.application_mode) {
        params.application_mode = filters.application_mode;
      }
      if (filters.academic_year) {
        params.academic_year = filters.academic_year;
      }
      if (filters.search.trim()) {
        params.search = filters.search.trim();
      }
      
      const data = await paymentEventService.fetchPaymentEvents(params);
      const events = Array.isArray(data) ? data : [];
      setPaymentEvents(events);
      
      // Extract unique academic years for filter dropdown
      const years = [...new Set(events.map(e => e.academic_year).filter(Boolean))];
      setAcademicYears(years.sort().reverse());
    } catch (err) {
      console.error('Error fetching payment events:', err);
      const errorMessage = formatErrorMessage(err);
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Re-fetch when sorting or filters change
  useEffect(() => {
    if (!loading) {
      fetchPaymentEvents();
    }
  }, [sortField, sortDirection, filters]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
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

  const handleFilterChange = (filterName, value) => {
    setFilters((prev) => ({
      ...prev,
      [filterName]: value,
    }));
  };

  const clearFilter = (filterName) => {
    setFilters((prev) => ({
      ...prev,
      [filterName]: '',
    }));
  };

  const clearAllFilters = () => {
    setFilters({
      application_mode: '',
      academic_year: '',
      search: '',
    });
  };

  const hasActiveFilters = filters.application_mode || filters.academic_year || filters.search;

  const handleCreateNew = () => {
    navigate('/payment-events/new');
  };

  const handleViewDetails = (event) => {
    navigate(`/payment-events/${event.id}`);
  };

  const handleEdit = (event) => {
    navigate(`/payment-events/${event.id}/edit`);
  };

  const handleDeleteClick = (event) => {
    setDeleteConfirmation(event);
  };

  const handleDeleteConfirm = async (forceDelete = false) => {
    if (!deleteConfirmation) return;

    setIsDeleting(true);
    try {
      await paymentEventService.deletePaymentEvent(deleteConfirmation.id, forceDelete);
      showSuccess('Payment event deleted successfully');
      setDeleteConfirmation(null);
      // Refresh the list
      fetchPaymentEvents();
    } catch (err) {
      console.error('Error deleting payment event:', err);
      
      // Check if error indicates transactions exist and force delete is available
      if (err.response?.data?.can_force_delete && !forceDelete) {
        // Update delete confirmation to show force delete option
        setDeleteConfirmation({
          ...deleteConfirmation,
          hasTransactions: true,
          transactionDetails: err.response.data,
        });
      } else {
        const errorMessage = formatErrorMessage(err);
        showError(errorMessage);
        setDeleteConfirmation(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteConfirmation(null);
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) {
      return (
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    return sortDirection === 'asc' ? (
      <svg className="w-4 h-4 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <LoadingSpinner size="lg" />
        <p className="text-jpcs-gray mt-4">Loading payment events...</p>
      </div>
    );
  }

  if (error && paymentEvents.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-tech p-8 border border-red-200">
        <div className="flex items-center gap-3 text-red-600">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div>
            <h3 className="font-semibold">Error Loading Payment Events</h3>
            <p className="text-sm">{error}</p>
          </div>
        </div>
        <button
          onClick={fetchPaymentEvents}
          className="mt-4 px-4 py-2 bg-jpcs-blue text-white rounded-lg hover:bg-jpcs-blue-dark transition-all"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-2xl shadow-tech border border-jpcs-blue-100">
        {/* Header */}
        <div className="p-6 border-b border-jpcs-blue-100">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-jpcs-blue rounded-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-jpcs-gray-dark">Payment Events</h2>
                <p className="text-sm text-jpcs-gray">Manage payment events and fees</p>
              </div>
            </div>
            <button
              onClick={handleCreateNew}
              className="px-6 py-3 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light flex items-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create New Event
            </button>
          </div>

        {/* Filters and Search */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search Input */}
            <div className="md:col-span-1">
              <label className="block text-xs font-semibold text-jpcs-gray-dark mb-2">
                Search
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Search by name or description..."
                  className="w-full pl-10 pr-4 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                />
                <svg
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-jpcs-gray"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            {/* Application Mode Filter */}
            <div>
              <label className="block text-xs font-semibold text-jpcs-gray-dark mb-2">
                Application Mode
              </label>
              <select
                value={filters.application_mode}
                onChange={(e) => handleFilterChange('application_mode', e.target.value)}
                className="w-full px-4 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
              >
                <option value="">All Modes</option>
                <option value="students">Specific Students</option>
                <option value="year_levels">Year Levels</option>
              </select>
            </div>

            {/* Academic Year Filter */}
            <div>
              <label className="block text-xs font-semibold text-jpcs-gray-dark mb-2">
                Academic Year
              </label>
              <select
                value={filters.academic_year}
                onChange={(e) => handleFilterChange('academic_year', e.target.value)}
                className="w-full px-4 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
              >
                <option value="">All Years</option>
                {academicYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Filters Display */}
          {hasActiveFilters && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-jpcs-gray">Active Filters:</span>
              
              {filters.search && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue rounded-full text-xs font-semibold">
                  Search: "{filters.search}"
                  <button
                    onClick={() => clearFilter('search')}
                    className="hover:bg-jpcs-blue-100 rounded-full p-0.5 transition-colors"
                  >
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </span>
              )}
              
              {filters.application_mode && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue rounded-full text-xs font-semibold">
                  Mode: {getApplicationModeLabel(filters.application_mode)}
                  <button
                    onClick={() => clearFilter('application_mode')}
                    className="hover:bg-jpcs-blue-100 rounded-full p-0.5 transition-colors"
                  >
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </span>
              )}
              
              {filters.academic_year && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue rounded-full text-xs font-semibold">
                  Year: {filters.academic_year}
                  <button
                    onClick={() => clearFilter('academic_year')}
                    className="hover:bg-jpcs-blue-100 rounded-full p-0.5 transition-colors"
                  >
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </span>
              )}
              
              <button
                onClick={clearAllFilters}
                className="text-xs text-jpcs-blue hover:text-jpcs-blue-dark font-semibold underline transition-colors"
              >
                Clear All
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      {paymentEvents.length === 0 ? (
        <div className="p-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-jpcs-blue-50 rounded-full mb-4">
            <svg className="w-8 h-8 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-jpcs-gray-dark mb-2">No Payment Events Yet</h3>
          <p className="text-jpcs-gray mb-6">Get started by creating your first payment event</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200" role="table" aria-label="Payment Events Table">
            <thead className="bg-gray-50">
              <tr>
                <th
                  className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('event_name')}
                  role="columnheader"
                  aria-sort={sortField === 'event_name' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleSort('event_name')}
                >
                  <div className="flex items-center gap-2">
                    Event Name
                    <SortIcon field="event_name" />
                  </div>
                </th>
                <th
                  className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('amount')}
                  role="columnheader"
                  aria-sort={sortField === 'amount' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleSort('amount')}
                >
                  <div className="flex items-center gap-2">
                    Amount
                    <SortIcon field="amount" />
                  </div>
                </th>
                <th
                  className="hidden md:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('application_mode')}
                  role="columnheader"
                  aria-sort={sortField === 'application_mode' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleSort('application_mode')}
                >
                  <div className="flex items-center gap-2">
                    Application Mode
                    <SortIcon field="application_mode" />
                  </div>
                </th>
                <th className="hidden lg:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                  Affected Students
                </th>
                <th
                  className="hidden sm:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('due_date')}
                  role="columnheader"
                  aria-sort={sortField === 'due_date' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleSort('due_date')}
                >
                  <div className="flex items-center gap-2">
                    Due Date
                    <SortIcon field="due_date" />
                  </div>
                </th>
                <th
                  className="hidden xl:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('created_at')}
                  role="columnheader"
                  aria-sort={sortField === 'created_at' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleSort('created_at')}
                >
                  <div className="flex items-center gap-2">
                    Created Date
                    <SortIcon field="created_at" />
                  </div>
                </th>
                <th className="px-4 sm:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider" role="columnheader">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paymentEvents.map((event) => (
                <tr key={event.id} className="hover:bg-jpcs-blue-50 transition-colors" role="row">
                  <td className="px-4 sm:px-6 py-4 text-sm font-semibold text-jpcs-gray-dark" role="cell">
                    <div className="max-w-xs truncate" title={event.event_name}>
                      {event.event_name}
                    </div>
                  </td>
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-semibold text-jpcs-cyan-dark" role="cell">
                    {formatAmount(event.amount)}
                  </td>
                  <td className="hidden md:table-cell px-4 sm:px-6 py-4 whitespace-nowrap text-sm" role="cell">
                    <span className="px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue border border-jpcs-blue-200 rounded-full text-xs font-semibold">
                      {getApplicationModeLabel(event.application_mode)}
                    </span>
                  </td>
                  <td className="hidden lg:table-cell px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-jpcs-gray-dark" role="cell">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-jpcs-gray" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                      <span aria-label={`${event.affected_students_count || 0} students affected`}>
                        {event.affected_students_count || 0}
                      </span>
                    </div>
                  </td>
                  <td className="hidden sm:table-cell px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-jpcs-gray" role="cell">
                    {formatDate(event.due_date)}
                  </td>
                  <td className="hidden xl:table-cell px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-jpcs-gray" role="cell">
                    {formatDate(event.created_at)}
                  </td>
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-right text-sm font-medium" role="cell">
                    <div className="flex items-center justify-end gap-1 sm:gap-2">
                      <button
                        onClick={() => handleViewDetails(event)}
                        className="p-2 text-jpcs-blue hover:bg-jpcs-blue-50 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-1"
                        title="View Details"
                        aria-label={`View details for ${event.event_name}`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleEdit(event)}
                        className="p-2 text-jpcs-blue hover:bg-jpcs-blue-50 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-1"
                        title="Edit"
                        aria-label={`Edit ${event.event_name}`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDeleteClick(event)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
                        title="Delete"
                        aria-label={`Delete ${event.event_name}`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteConfirmation}
        onClose={handleDeleteCancel}
        onConfirm={() => handleDeleteConfirm(deleteConfirmation?.hasTransactions)}
        title="Delete Payment Event"
        message={
          deleteConfirmation
            ? `Are you sure you want to delete "${deleteConfirmation.event_name}"?`
            : ''
        }
        confirmText={deleteConfirmation?.hasTransactions ? "Force Delete" : "Delete Event"}
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
      >
        {deleteConfirmation && (
          <>
            <div className="bg-jpcs-blue-50 border border-jpcs-blue-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 text-sm text-jpcs-gray-dark">
                <svg className="w-5 h-5 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <span>
                  <span className="font-semibold">{deleteConfirmation.affected_students_count || 0}</span> student{deleteConfirmation.affected_students_count !== 1 ? 's' : ''} will be affected
                </span>
              </div>
            </div>
            
            {deleteConfirmation.hasTransactions && deleteConfirmation.transactionDetails && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-red-800 mb-2">
                      This payment event has existing transactions
                    </p>
                    <p className="text-sm text-red-700 mb-2">
                      {deleteConfirmation.transactionDetails.total_payments} payment(s) with {deleteConfirmation.transactionDetails.total_transactions} transaction(s) will be permanently deleted.
                    </p>
                    <p className="text-xs text-red-600 font-medium">
                      {deleteConfirmation.transactionDetails.force_delete_warning}
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <p className="text-sm text-red-600">
              This action cannot be undone. All associated payment records will be deleted.
            </p>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}

export default PaymentEventList;
