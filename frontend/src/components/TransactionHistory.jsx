import PropTypes from 'prop-types';

/**
 * TransactionHistory Component
 * 
 * Displays a list of payment transactions in chronological order with running totals.
 * This is a presentational component that receives transaction data as props.
 * 
 * Features:
 * - Displays transactions sorted by date (most recent first)
 * - Shows date, amount, payment method for each transaction
 * - Displays user who recorded each transaction
 * - Shows reference numbers and remarks if present
 * - Calculates and displays running total
 * - Formats currency values consistently
 * - Handles empty state when no transactions exist
 * 
 * @param {Object} props
 * @param {Array} props.transactions - Array of transaction objects
 * @param {number} props.totalAmountDue - Total amount due for the payment
 * 
 * @example
 * <TransactionHistory 
 *   transactions={transactionList}
 *   totalAmountDue={10000.00}
 * />
 */
function TransactionHistory({ transactions = [], totalAmountDue = 0 }) {
  // Payment method display mapping
  const paymentMethodLabels = {
    cash: 'Cash',
    check: 'Check',
    bank_transfer: 'Bank Transfer',
    online_payment: 'Online Payment',
    credit_card: 'Credit Card',
    debit_card: 'Debit Card',
    other: 'Other',
  };

  // Format payment method for display
  const formatPaymentMethod = (method) => {
    return paymentMethodLabels[method] || method;
  };

  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Sort transactions by date (most recent first)
  const sortedTransactions = [...transactions].sort((a, b) => {
    return new Date(b.payment_date) - new Date(a.payment_date);
  });

  // Calculate running total
  const totalPaid = transactions.reduce((sum, transaction) => {
    return sum + parseFloat(transaction.amount_paid || 0);
  }, 0);

  // Empty state
  if (transactions.length === 0) {
    return (
      <div className="bg-jpcs-blue-50 border-2 border-dashed border-jpcs-blue-200 rounded-xl p-8 text-center">
        <svg 
          className="w-12 h-12 text-jpcs-blue mx-auto mb-3" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
          />
        </svg>
        <h3 className="text-lg font-bold text-jpcs-gray-dark mb-1">No Transactions Yet</h3>
        <p className="text-sm text-jpcs-gray">
          No payment transactions have been recorded for this payment.
        </p>
      </div>
    );
  }

  // Render transactions list with timeline layout
  return (
    <div className="space-y-4">
      {/* Transactions List - Timeline Layout */}
      <div className="relative space-y-4">
        {/* Timeline Line */}
        <div className="absolute left-4 sm:left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-jpcs-blue via-jpcs-blue-light to-transparent" aria-hidden="true" />
        
        {sortedTransactions.map((transaction, index) => {
          // Calculate running total up to this transaction (in reverse chronological order)
          const runningTotal = sortedTransactions
            .slice(0, index + 1)
            .reduce((sum, t) => sum + parseFloat(t.amount_paid || 0), 0);

          return (
            <div
              key={transaction.id}
              className="relative pl-10 sm:pl-14 animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Timeline Dot */}
              <div className="absolute left-2.5 sm:left-4 top-2 w-3 h-3 sm:w-4 sm:h-4 bg-jpcs-blue rounded-full border-2 sm:border-4 border-white shadow-md animate-bounce-in" aria-hidden="true" />
              
              {/* Transaction Card */}
              <div className="bg-white border border-jpcs-blue-100 rounded-xl p-3 sm:p-4 hover:shadow-lg hover:border-jpcs-blue transition-all transform hover:-translate-y-1">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-3 mb-3">
                  {/* Left side: Amount and Date */}
                  <div className="flex-1">
                    <p className="text-base sm:text-lg font-bold text-jpcs-gray-dark">
                      ₱{parseFloat(transaction.amount_paid).toFixed(2)}
                    </p>
                    <p className="text-xs sm:text-sm text-jpcs-gray flex items-center gap-1 mt-1">
                      <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      {formatDate(transaction.payment_date)}
                    </p>
                  </div>

                  {/* Right side: Payment Method and User */}
                  <div className="text-left sm:text-right">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-jpcs-blue-50 text-jpcs-blue rounded-lg text-xs sm:text-sm font-semibold">
                      <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                      </svg>
                      {formatPaymentMethod(transaction.payment_method)}
                    </div>
                    {transaction.created_by_name && (
                      <p className="text-xs text-jpcs-gray mt-1 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        {transaction.created_by_name}
                      </p>
                    )}
                  </div>
                </div>

                {/* Reference Number (if present) */}
                {transaction.reference_number && (
                  <div className="mb-2 p-2 bg-jpcs-gray-50 rounded-lg">
                    <p className="text-xs text-jpcs-gray flex items-center gap-1">
                      <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                      </svg>
                      <span className="font-semibold">Ref:</span> 
                      <span className="break-all">{transaction.reference_number}</span>
                    </p>
                  </div>
                )}

                {/* Remarks (if present) */}
                {transaction.remarks && (
                  <div className="mb-2 p-2 bg-blue-50 rounded-lg border-l-2 border-jpcs-blue">
                    <p className="text-xs text-jpcs-gray-dark italic flex items-start gap-1">
                      <svg className="w-3 h-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                      </svg>
                      <span className="break-words">"{transaction.remarks}"</span>
                    </p>
                  </div>
                )}

                {/* Running Total for this transaction */}
                <div className="pt-2 border-t border-jpcs-blue-100">
                  <p className="text-xs text-jpcs-gray flex items-center justify-between">
                    <span>Running Total:</span>
                    <span className="font-bold text-jpcs-blue text-sm">₱{runningTotal.toFixed(2)}</span>
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Card */}
      <div className="bg-gradient-to-r from-jpcs-blue to-jpcs-blue-light text-white rounded-xl p-4 sm:p-5 shadow-lg hover:shadow-xl transition-shadow animate-slide-up">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm font-semibold">Total Paid</p>
            </div>
            <p className="text-xl sm:text-2xl font-bold">₱{totalPaid.toFixed(2)}</p>
          </div>
          
          {totalAmountDue > 0 && (
            <>
              <div className="flex justify-between items-center text-xs sm:text-sm opacity-90">
                <p>Total Due</p>
                <p className="font-semibold">₱{totalAmountDue.toFixed(2)}</p>
              </div>
              <div className="flex justify-between items-center text-xs sm:text-sm pt-2 border-t border-white/30">
                <p className="font-semibold flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  Remaining Balance
                </p>
                <p className="font-bold text-base sm:text-lg">₱{Math.max(0, totalAmountDue - totalPaid).toFixed(2)}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Transaction Count */}
      <div className="text-center p-3 bg-jpcs-gray-50 rounded-lg">
        <p className="text-xs sm:text-sm text-jpcs-gray flex items-center justify-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <span className="font-semibold">{transactions.length}</span> transaction{transactions.length !== 1 ? 's' : ''} recorded
        </p>
      </div>
    </div>
  );
}

TransactionHistory.propTypes = {
  transactions: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      amount_paid: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      payment_date: PropTypes.string.isRequired,
      payment_method: PropTypes.string.isRequired,
      reference_number: PropTypes.string,
      remarks: PropTypes.string,
      created_by_name: PropTypes.string,
    })
  ),
  totalAmountDue: PropTypes.number,
};

export default TransactionHistory;
