import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import paymentEventService from '../services/paymentEventService';
import studentService from '../services/studentService';
import LoadingSpinner from './LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage, extractFieldErrors } from '../utils/errorHandler';

function PaymentEventForm({ eventData = null, isEdit = false }) {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    event_name: '',
    amount: '',
    description: '',
    academic_year: '',
    due_date: '',
    application_mode: 'students',
  });

  // Target state
  const [targetStudents, setTargetStudents] = useState([]);
  const [targetYearLevels, setTargetYearLevels] = useState([]);

  // Validation and UI state
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');

  const yearLevelOptions = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

  // Load students on mount
  useEffect(() => {
    fetchStudents();
  }, []);

  // Pre-populate form if editing
  useEffect(() => {
    if (eventData && isEdit) {
      setFormData({
        event_name: eventData.event_name || '',
        amount: eventData.amount || '',
        description: eventData.description || '',
        academic_year: eventData.academic_year || '',
        due_date: eventData.due_date || '',
        application_mode: eventData.application_mode || 'students',
      });
      
      if (eventData.application_mode === 'year_levels' && eventData.target_year_levels) {
        setTargetYearLevels(eventData.target_year_levels);
      }
      
      // Fetch summary to check for completed payments
      fetchEventSummary();
    }
  }, [eventData, isEdit]);

  const fetchEventSummary = async () => {
    if (!eventData || !isEdit) return;
    
    try {
      const summary = await paymentEventService.fetchPaymentEventSummary(eventData.id);
      if (summary.completed_count > 0) {
        setWarningMessage(
          `Warning: This payment event has ${summary.completed_count} completed payment(s). ` +
          'Changes to the event will not affect already completed payments.'
        );
      }
    } catch (err) {
      console.error('Error fetching event summary:', err);
      // Don't show error to user - this is just for warning display
    }
  };

  const fetchStudents = async () => {
    try {
      setLoadingStudents(true);
      const data = await studentService.getAllStudents();
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching students:', err);
      showError('Failed to load students');
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    
    // Clear error for this field
    if (formErrors[name]) {
      setFormErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleApplicationModeChange = (mode) => {
    setFormData((prev) => ({
      ...prev,
      application_mode: mode,
    }));
    
    // Clear target data when switching modes
    setTargetStudents([]);
    setTargetYearLevels([]);
    
    // Clear related errors
    setFormErrors((prev) => ({
      ...prev,
      target_students: '',
      target_year_levels: '',
    }));
  };

  const handleStudentToggle = (studentId) => {
    setTargetStudents((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId);
      } else {
        return [...prev, studentId];
      }
    });
    
    // Clear error
    if (formErrors.target_students) {
      setFormErrors((prev) => ({
        ...prev,
        target_students: '',
      }));
    }
  };

  const filteredStudents = students.filter((student) => {
    if (!studentSearchTerm.trim()) return true;
    const term = studentSearchTerm.toLowerCase();
    return (
      student.full_name.toLowerCase().includes(term) ||
      student.student_id.toLowerCase().includes(term) ||
      student.year_level.toLowerCase().includes(term)
    );
  });

  const handleYearLevelToggle = (yearLevel) => {
    setTargetYearLevels((prev) => {
      if (prev.includes(yearLevel)) {
        return prev.filter((level) => level !== yearLevel);
      } else {
        return [...prev, yearLevel];
      }
    });
    
    // Clear error
    if (formErrors.target_year_levels) {
      setFormErrors((prev) => ({
        ...prev,
        target_year_levels: '',
      }));
    }
  };

  const validateForm = () => {
    const errors = {};

    // Event name validation
    if (!formData.event_name.trim()) {
      errors.event_name = 'Event name is required';
    } else if (formData.event_name.trim().length < 3) {
      errors.event_name = 'Event name must be at least 3 characters';
    }

    // Amount validation
    if (!formData.amount) {
      errors.amount = 'Amount is required';
    } else if (parseFloat(formData.amount) <= 0) {
      errors.amount = 'Amount must be a positive value';
    } else if (parseFloat(formData.amount) > 9999999.99) {
      errors.amount = 'Amount cannot exceed 9,999,999.99';
    }

    // Academic year validation
    if (!formData.academic_year.trim()) {
      errors.academic_year = 'Academic year is required';
    } else if (!/^\d{4}-\d{4}$/.test(formData.academic_year)) {
      errors.academic_year = 'Academic year must be in format YYYY-YYYY (e.g., 2024-2025)';
    } else {
      const [startYear, endYear] = formData.academic_year.split('-').map(Number);
      if (endYear !== startYear + 1) {
        errors.academic_year = 'Academic year must be consecutive years (e.g., 2024-2025)';
      }
    }

    // Due date validation
    if (!formData.due_date) {
      errors.due_date = 'Due date is required';
    }

    // Target validation (only for create mode)
    if (!isEdit) {
      if (formData.application_mode === 'students') {
        if (targetStudents.length === 0) {
          errors.target_students = 'At least one student must be selected';
        }
      } else if (formData.application_mode === 'year_levels') {
        if (targetYearLevels.length === 0) {
          errors.target_year_levels = 'At least one year level must be selected';
        }
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      showError('Please fix the validation errors');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        event_name: formData.event_name.trim(),
        amount: parseFloat(formData.amount),
        description: formData.description.trim(),
        academic_year: formData.academic_year.trim(),
        due_date: formData.due_date,
        application_mode: formData.application_mode,
      };

      // Add target data for create mode
      if (!isEdit) {
        if (formData.application_mode === 'students') {
          payload.target_students = targetStudents;
        } else if (formData.application_mode === 'year_levels') {
          payload.target_year_levels = targetYearLevels;
        }
      }

      if (isEdit && eventData) {
        // Update existing event
        await paymentEventService.updatePaymentEvent(eventData.id, payload);
        showSuccess('Payment event updated successfully');
      } else {
        // Create new event
        await paymentEventService.createPaymentEvent(payload);
        showSuccess('Payment event created successfully');
      }

      // Navigate to payment events list
      navigate('/payment-events');
    } catch (err) {
      console.error('Error saving payment event:', err);
      const fieldErrors = extractFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
      } else {
        const errorMessage = formatErrorMessage(err);
        showError(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-tech p-4 sm:p-6 lg:p-8 border border-jpcs-blue-100">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-jpcs-blue rounded-xl">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-jpcs-gray-dark">
          {isEdit ? 'Edit Payment Event' : 'Create Payment Event'}
        </h2>
      </div>

      {/* Warning message for events with completed payments */}
      {isEdit && warningMessage && (
        <div className="mb-6 p-4 bg-yellow-50 border-2 border-yellow-300 rounded-xl flex items-start gap-3">
          <svg className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div className="flex-1">
            <h3 className="font-semibold text-yellow-800 mb-1">Warning</h3>
            <p className="text-sm text-yellow-700">{warningMessage}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Event Name */}
        <div>
          <label htmlFor="event_name" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Event Name *
          </label>
          <input
            type="text"
            id="event_name"
            name="event_name"
            value={formData.event_name}
            onChange={handleFormChange}
            className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
            placeholder="e.g., Laboratory Fee - Physics"
            aria-required="true"
            aria-invalid={!!formErrors.event_name}
            aria-describedby={formErrors.event_name ? "event_name-error" : undefined}
          />
          {formErrors.event_name && (
            <p id="event_name-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {formErrors.event_name}
            </p>
          )}
        </div>

        {/* Amount */}
        <div>
          <label htmlFor="amount" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Amount *
          </label>
          <input
            type="number"
            id="amount"
            name="amount"
            value={formData.amount}
            onChange={handleFormChange}
            step="0.01"
            min="0"
            max="9999999.99"
            className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
            placeholder="e.g., 1500.00"
            aria-required="true"
            aria-invalid={!!formErrors.amount}
            aria-describedby={formErrors.amount ? "amount-error" : undefined}
          />
          {formErrors.amount && (
            <p id="amount-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {formErrors.amount}
            </p>
          )}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleFormChange}
            rows="3"
            className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all resize-none"
            placeholder="e.g., Physics laboratory fee for semester 1"
            aria-describedby={formErrors.description ? "description-error" : undefined}
          />
          {formErrors.description && (
            <p id="description-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {formErrors.description}
            </p>
          )}
        </div>

        {/* Academic Year */}
        <div>
          <label htmlFor="academic_year" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Academic Year *
          </label>
          <input
            type="text"
            id="academic_year"
            name="academic_year"
            value={formData.academic_year}
            onChange={handleFormChange}
            className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
            placeholder="e.g., 2024-2025"
            aria-required="true"
            aria-invalid={!!formErrors.academic_year}
            aria-describedby={formErrors.academic_year ? "academic_year-error" : undefined}
          />
          {formErrors.academic_year && (
            <p id="academic_year-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {formErrors.academic_year}
            </p>
          )}
        </div>

        {/* Due Date */}
        <div>
          <label htmlFor="due_date" className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
            Due Date *
          </label>
          <input
            type="date"
            id="due_date"
            name="due_date"
            value={formData.due_date}
            onChange={handleFormChange}
            className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
            aria-required="true"
            aria-invalid={!!formErrors.due_date}
            aria-describedby={formErrors.due_date ? "due_date-error" : undefined}
          />
          {formErrors.due_date && (
            <p id="due_date-error" className="text-red-600 text-sm mt-2 flex items-center gap-1" role="alert">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {formErrors.due_date}
            </p>
          )}
        </div>

        {/* Application Mode Selection */}
        <div role="group" aria-labelledby="application-mode-label">
          <label id="application-mode-label" className="block text-sm font-semibold text-jpcs-gray-dark mb-3">
            Application Mode *
          </label>
          <div className="flex flex-col sm:flex-row gap-4">
            <label className={`flex-1 cursor-pointer ${isEdit ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <input
                type="radio"
                name="application_mode"
                value="students"
                checked={formData.application_mode === 'students'}
                onChange={(e) => handleApplicationModeChange(e.target.value)}
                disabled={isEdit}
                className="sr-only"
                aria-label="Specific Students - Select individual students"
              />
              <div className={`p-4 border-2 rounded-xl transition-all ${
                formData.application_mode === 'students'
                  ? 'border-jpcs-blue bg-jpcs-blue-50 shadow-md'
                  : 'border-jpcs-blue-100 hover:border-jpcs-blue-200 hover:shadow-sm'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    formData.application_mode === 'students'
                      ? 'border-jpcs-blue'
                      : 'border-jpcs-gray-300'
                  }`} aria-hidden="true">
                    {formData.application_mode === 'students' && (
                      <div className="w-3 h-3 rounded-full bg-jpcs-blue"></div>
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-jpcs-gray-dark">Specific Students</div>
                    <div className="text-sm text-jpcs-gray">Select individual students</div>
                  </div>
                </div>
              </div>
            </label>

            <label className={`flex-1 cursor-pointer ${isEdit ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <input
                type="radio"
                name="application_mode"
                value="year_levels"
                checked={formData.application_mode === 'year_levels'}
                onChange={(e) => handleApplicationModeChange(e.target.value)}
                disabled={isEdit}
                className="sr-only"
                aria-label="Year Levels - Apply to entire year levels"
              />
              <div className={`p-4 border-2 rounded-xl transition-all ${
                formData.application_mode === 'year_levels'
                  ? 'border-jpcs-blue bg-jpcs-blue-50 shadow-md'
                  : 'border-jpcs-blue-100 hover:border-jpcs-blue-200 hover:shadow-sm'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    formData.application_mode === 'year_levels'
                      ? 'border-jpcs-blue'
                      : 'border-jpcs-gray-300'
                  }`} aria-hidden="true">
                    {formData.application_mode === 'year_levels' && (
                      <div className="w-3 h-3 rounded-full bg-jpcs-blue"></div>
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-jpcs-gray-dark">Year Levels</div>
                    <div className="text-sm text-jpcs-gray">Apply to entire year levels</div>
                  </div>
                </div>
              </div>
            </label>
          </div>
          {isEdit && (
            <p className="text-sm text-jpcs-gray mt-2 flex items-center gap-1" role="status">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 011 1v4a1 1 0 11-2 0V7a1 1 0 011-1zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              Application mode cannot be changed after creation
            </p>
          )}
        </div>

        {/* Student Selection (conditional) */}
        {formData.application_mode === 'students' && !isEdit && (
          <div>
            <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Select Students *
            </label>
            <div className="relative">
              <div
                className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus-within:ring-2 focus-within:ring-jpcs-blue focus-within:border-jpcs-blue transition-all cursor-pointer"
                onClick={() => setShowStudentDropdown(!showStudentDropdown)}
              >
                <div className="flex items-center justify-between">
                  <span className={targetStudents.length > 0 ? 'text-jpcs-gray-dark' : 'text-jpcs-gray-light'}>
                    {targetStudents.length > 0
                      ? `${targetStudents.length} student${targetStudents.length !== 1 ? 's' : ''} selected`
                      : 'Click to select students'}
                  </span>
                  <svg
                    className={`w-5 h-5 text-jpcs-gray transition-transform ${showStudentDropdown ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              {showStudentDropdown && (
                <div className="absolute z-10 w-full mt-2 bg-white border-2 border-jpcs-blue-100 rounded-xl shadow-lg max-h-96 overflow-hidden">
                  {/* Search Input */}
                  <div className="p-3 border-b border-jpcs-blue-100">
                    <input
                      type="text"
                      value={studentSearchTerm}
                      onChange={(e) => setStudentSearchTerm(e.target.value)}
                      placeholder="Search students..."
                      className="w-full px-3 py-2 border border-jpcs-blue-100 rounded-lg focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>

                  {/* Student List */}
                  <div className="max-h-64 overflow-y-auto">
                    {loadingStudents ? (
                      <div className="p-4 text-center">
                        <LoadingSpinner size="sm" />
                        <p className="text-sm text-jpcs-gray mt-2">Loading students...</p>
                      </div>
                    ) : filteredStudents.length === 0 ? (
                      <div className="p-4 text-center text-jpcs-gray">
                        No students found
                      </div>
                    ) : (
                      filteredStudents.map((student) => (
                        <label
                          key={student.id}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-jpcs-blue-50 cursor-pointer transition-colors border-b border-jpcs-blue-50 last:border-b-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={targetStudents.includes(student.id)}
                            onChange={() => handleStudentToggle(student.id)}
                            className="w-4 h-4 text-jpcs-blue border-jpcs-gray-300 rounded focus:ring-jpcs-blue"
                          />
                          <div className="flex-1">
                            <div className="font-semibold text-jpcs-gray-dark">{student.full_name}</div>
                            <div className="text-sm text-jpcs-gray">
                              {student.student_id} • {student.year_level}
                            </div>
                          </div>
                        </label>
                      ))
                    )}
                  </div>

                  {/* Footer */}
                  <div className="p-3 border-t border-jpcs-blue-100 bg-jpcs-blue-50">
                    <button
                      type="button"
                      onClick={() => setShowStudentDropdown(false)}
                      className="w-full px-4 py-2 bg-jpcs-blue text-white rounded-lg hover:bg-jpcs-blue-dark transition-all font-semibold"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
            {formErrors.target_students && (
              <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formErrors.target_students}
              </p>
            )}
          </div>
        )}

        {/* Year Level Selection (conditional) */}
        {formData.application_mode === 'year_levels' && !isEdit && (
          <div>
            <label className="block text-sm font-semibold text-jpcs-gray-dark mb-3">
              Select Year Levels *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {yearLevelOptions.map((yearLevel) => (
                <label
                  key={yearLevel}
                  className="flex items-center gap-3 p-4 border-2 border-jpcs-blue-100 rounded-xl hover:bg-jpcs-blue-50 cursor-pointer transition-all"
                >
                  <input
                    type="checkbox"
                    checked={targetYearLevels.includes(yearLevel)}
                    onChange={() => handleYearLevelToggle(yearLevel)}
                    className="w-5 h-5 text-jpcs-blue border-jpcs-gray-300 rounded focus:ring-jpcs-blue"
                  />
                  <div className="flex-1">
                    <div className="font-semibold text-jpcs-gray-dark">{yearLevel}</div>
                    <div className="text-sm text-jpcs-gray">
                      {students.filter((s) => s.year_level === yearLevel).length} students
                    </div>
                  </div>
                </label>
              ))}
            </div>
            {targetYearLevels.length > 0 && (
              <p className="text-sm text-jpcs-blue mt-2 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 011 1v4a1 1 0 11-2 0V7a1 1 0 011-1zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                {targetYearLevels.length} year level{targetYearLevels.length !== 1 ? 's' : ''} selected
              </p>
            )}
            {formErrors.target_year_levels && (
              <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formErrors.target_year_levels}
              </p>
            )}
          </div>
        )}

        {/* Display selected year levels in edit mode */}
        {formData.application_mode === 'year_levels' && isEdit && targetYearLevels.length > 0 && (
          <div>
            <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
              Target Year Levels
            </label>
            <div className="flex flex-wrap gap-2">
              {targetYearLevels.map((yearLevel) => (
                <span
                  key={yearLevel}
                  className="px-3 py-1 bg-jpcs-blue-50 text-jpcs-blue border border-jpcs-blue-200 rounded-lg text-sm font-semibold"
                >
                  {yearLevel}
                </span>
              ))}
            </div>
            <p className="text-sm text-jpcs-gray mt-2 flex items-center gap-1">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 011 1v4a1 1 0 11-2 0V7a1 1 0 011-1zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              Target year levels cannot be changed after creation
            </p>
          </div>
        )}

        {/* Form Actions */}
        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-jpcs-blue-100">
          <button
            type="button"
            onClick={() => navigate('/payment-events')}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-6 py-3 border-2 border-jpcs-gray-200 text-jpcs-gray-dark rounded-xl hover:bg-jpcs-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-gray focus:ring-offset-2"
            aria-label="Cancel and return to payment events list"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all focus:outline-none focus:ring-2 focus:ring-jpcs-blue focus:ring-offset-2"
            aria-label={isEdit ? 'Update payment event' : 'Create payment event'}
          >
            {isSubmitting && <LoadingSpinner size="sm" />}
            {isSubmitting ? 'Saving...' : isEdit ? 'Update Event' : 'Create Event'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PaymentEventForm;
