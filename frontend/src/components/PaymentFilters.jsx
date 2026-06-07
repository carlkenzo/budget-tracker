import { useState, useEffect } from 'react';
import paymentEventService from '../services/paymentEventService';
import studentService from '../services/studentService';
import LoadingSpinner from './LoadingSpinner';

const PaymentFilters = ({ filters, onFilterChange, onClearFilters }) => {
  const [paymentEvents, setPaymentEvents] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const paymentStatuses = [
    { value: 'pending', label: 'Pending' },
    { value: 'partially_paid', label: 'Partially Paid' },
    { value: 'paid', label: 'Paid' },
  ];

  const yearLevelOptions = [
    { value: '1st Year', label: '1st Year' },
    { value: '2nd Year', label: '2nd Year' },
    { value: '3rd Year', label: '3rd Year' },
    { value: '4th Year', label: '4th Year' },
  ];

  useEffect(() => {
    fetchFilterData();
  }, []);

  const fetchFilterData = async () => {
    try {
      setLoading(true);
      const [eventsData, studentsData] = await Promise.all([
        paymentEventService.fetchPaymentEvents(),
        studentService.getAllStudents(),
      ]);
      
      setPaymentEvents(Array.isArray(eventsData) ? eventsData : []);
      setStudents(Array.isArray(studentsData) ? studentsData : []);
    } catch (error) {
      console.error('Error fetching filter data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterName, value) => {
    onFilterChange({
      ...filters,
      [filterName]: value,
    });
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.payment_event) count++;
    if (filters.student) count++;
    if (filters.status) count++;
    if (filters.year_level) count++;
    return count;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-tech p-6 border border-jpcs-blue-100">
        <div className="flex justify-center items-center py-4">
          <LoadingSpinner size="sm" text="Loading filters..." />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-tech p-6 border border-jpcs-blue-100">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-jpcs-gray-dark">
          Filters
          {getActiveFilterCount() > 0 && (
            <span className="ml-2 text-sm bg-jpcs-blue text-white px-2 py-1 rounded-full">
              {getActiveFilterCount()} active
            </span>
          )}
        </h2>
        {getActiveFilterCount() > 0 && (
          <button
            onClick={onClearFilters}
            className="text-sm text-jpcs-blue hover:text-jpcs-blue-dark font-semibold flex items-center gap-1 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Clear All Filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Payment Event Filter */}
        <div>
          <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Payment Event
          </label>
          <select
            value={filters.payment_event || ''}
            onChange={(e) => handleFilterChange('payment_event', e.target.value)}
            className="w-full px-3 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all bg-white"
          >
            <option value="">All Payment Events</option>
            {paymentEvents.map((event) => (
              <option key={event.id} value={event.id}>
                {event.event_name}
              </option>
            ))}
          </select>
        </div>

        {/* Student Filter */}
        <div>
          <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Student
          </label>
          <select
            value={filters.student || ''}
            onChange={(e) => handleFilterChange('student', e.target.value)}
            className="w-full px-3 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all bg-white"
          >
            <option value="">All Students</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.full_name} ({student.student_id})
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Status
          </label>
          <select
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="w-full px-3 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all bg-white"
          >
            <option value="">All Statuses</option>
            {paymentStatuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        {/* Year Level Filter */}
        <div>
          <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Year Level
          </label>
          <select
            value={filters.year_level || ''}
            onChange={(e) => handleFilterChange('year_level', e.target.value)}
            className="w-full px-3 py-2 border-2 border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all bg-white"
          >
            <option value="">All Year Levels</option>
            {yearLevelOptions.map((level) => (
              <option key={level.value} value={level.value}>
                {level.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default PaymentFilters;
