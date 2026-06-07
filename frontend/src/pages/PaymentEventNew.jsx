import PaymentEventForm from '../components/PaymentEventForm';

function PaymentEventNew() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => window.history.back()}
          className="p-2 hover:bg-jpcs-blue-50 rounded-lg transition-all"
        >
          <svg className="w-6 h-6 text-jpcs-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="text-4xl font-bold text-jpcs-gray-dark">Create Payment Event</h1>
          <p className="text-jpcs-gray mt-1">Define a new payment event for students</p>
        </div>
      </div>
      <PaymentEventForm />
    </div>
  );
}

export default PaymentEventNew;
