import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import PaymentEventForm from '../components/PaymentEventForm';
import paymentEventService from '../services/paymentEventService';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage } from '../utils/errorHandler';

function PaymentEventEdit() {
  const { id } = useParams();
  const { showError } = useToast();
  const [eventData, setEventData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEventData();
  }, [id]);

  const fetchEventData = async () => {
    try {
      setLoading(true);
      const data = await paymentEventService.fetchPaymentEventDetails(id);
      setEventData(data);
    } catch (err) {
      console.error('Error fetching payment event:', err);
      const errorMessage = formatErrorMessage(err);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <LoadingSpinner size="lg" />
        <p className="text-jpcs-gray mt-4">Loading payment event...</p>
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="bg-white rounded-2xl shadow-tech p-8 border border-red-200">
        <div className="flex items-center gap-3 text-red-600">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div>
            <h3 className="font-semibold">Payment Event Not Found</h3>
            <p className="text-sm">The payment event you're looking for doesn't exist.</p>
          </div>
        </div>
      </div>
    );
  }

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
          <h1 className="text-4xl font-bold text-jpcs-gray-dark">Edit Payment Event</h1>
          <p className="text-jpcs-gray mt-1">Update payment event information</p>
        </div>
      </div>
      <PaymentEventForm eventData={eventData} isEdit={true} />
    </div>
  );
}

export default PaymentEventEdit;
