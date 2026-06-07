import { useState } from 'react';
import StatusBadge from './StatusBadge';
import ProgressBar from './ProgressBar';

const PaymentList = ({ payments, onMakePayment, onViewDetails }) => {
  const [sortField, setSortField] = useState('created_at');
  const [sortDirection, setSortDirection] = useState('desc');

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedPayments = [...payments].sort((a, b) => {
    let aValue = a[sortField];
    let bValue = b[sortField];

    // Handle nested fields
    if (sortField === 'student_name') {
      aValue = a.student_name?.toLowerCase() || '';
      bValue = b.student_name?.toLowerCase() || '';
    } else if (sortField === 'payment_event_name') {
      aValue = a.payment_event_name?.toLowerCase() || '';
      bValue = b.payment_event_name?.toLowerCase() || '';
    } else if (typeof aValue === 'string') {
      aValue = aValue.toLowerCase();
      bValue = bValue.toLowerCase();
    }

    if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP',
    }).format(amount);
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
      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  const canMakePayment = (payment) => {
    return payment.status === 'pending' || payment.status === 'partially_paid';
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('student_name')}
            >
              <div className="flex items-center gap-2">
                Student
                <SortIcon field="student_name" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('payment_event_name')}
            >
              <div className="flex items-center gap-2">
                Payment Event
                <SortIcon field="payment_event_name" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('total_amount_due')}
            >
              <div className="flex items-center gap-2">
                Total Due
                <SortIcon field="total_amount_due" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('amount_paid')}
            >
              <div className="flex items-center gap-2">
                Amount Paid
                <SortIcon field="amount_paid" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('remaining_balance')}
            >
              <div className="flex items-center gap-2">
                Remaining
                <SortIcon field="remaining_balance" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('status')}
            >
              <div className="flex items-center gap-2">
                Status
                <SortIcon field="status" />
              </div>
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Progress
            </th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {sortedPayments.map((payment) => (
            <tr key={payment.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm font-medium text-gray-900">
                  {payment.student_name || 'N/A'}
                </div>
                <div className="text-xs text-gray-500">
                  {payment.student_id || ''}
                </div>
              </td>
              <td className="px-6 py-4">
                <div 
                  className="text-sm text-gray-900 max-w-xs truncate"
                  title={payment.payment_event_name}
                >
                  {payment.payment_event_name || 'N/A'}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                {formatAmount(payment.total_amount_due)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {formatAmount(payment.amount_paid)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {formatAmount(payment.remaining_balance)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <StatusBadge status={payment.status} />
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="w-32">
                  <ProgressBar 
                    amountPaid={parseFloat(payment.amount_paid)} 
                    totalDue={parseFloat(payment.total_amount_due)} 
                  />
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <div className="flex justify-end gap-2">
                  {canMakePayment(payment) && (
                    <button
                      onClick={() => onMakePayment(payment)}
                      className="bg-jpcs-cyan hover:bg-jpcs-cyan-dark text-white px-3 py-1 rounded-lg text-xs font-semibold transition-colors"
                    >
                      Make Payment
                    </button>
                  )}
                  <button
                    onClick={() => onViewDetails(payment)}
                    className="text-jpcs-blue hover:text-jpcs-blue-dark font-semibold transition-colors"
                  >
                    View Details
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {sortedPayments.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No payments found
        </div>
      )}
    </div>
  );
};

export default PaymentList;
