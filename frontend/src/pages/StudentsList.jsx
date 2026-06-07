import { useState, useEffect } from 'react';
import studentService from '../services/studentService';
import StudentTable from '../components/StudentTable';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { formatErrorMessage, extractFieldErrors } from '../utils/errorHandler';

function StudentsList() {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterYearLevel, setFilterYearLevel] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [currentStudent, setCurrentStudent] = useState(null);
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [formData, setFormData] = useState({
    student_id: '',
    full_name: '',
    email: '',
    phone_number: '',
    enrollment_year: new Date().getFullYear(),
    year_level: '1st Year',
    program: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const studentsPerPage = 10;
  const { showSuccess, showError } = useToast();

  const yearLevelOptions = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    filterStudents();
  }, [students, searchTerm, filterYearLevel]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await studentService.getAllStudents();
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching students:', err);
      const errorMessage = formatErrorMessage(err);
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const filterStudents = () => {
    let filtered = [...students];

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (student) =>
          student.full_name.toLowerCase().includes(term) ||
          student.student_id.toLowerCase().includes(term) ||
          student.email.toLowerCase().includes(term)
      );
    }

    // Filter by year level
    if (filterYearLevel) {
      filtered = filtered.filter((student) => student.year_level === filterYearLevel);
    }

    setFilteredStudents(filtered);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleAddStudent = () => {
    setCurrentStudent(null);
    setFormData({
      student_id: '',
      full_name: '',
      email: '',
      phone_number: '',
      enrollment_year: new Date().getFullYear(),
      year_level: '1st Year',
      program: '',
    });
    setFormErrors({});
    setShowModal(true);
  };

  const handleEditStudent = (student) => {
    setCurrentStudent(student);
    setFormData({
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      phone_number: student.phone_number,
      enrollment_year: student.enrollment_year,
      year_level: student.year_level || '1st Year',
      program: student.program,
    });
    setFormErrors({});
    setShowModal(true);
  };

  const handleDeleteStudent = (student) => {
    setStudentToDelete(student);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      await studentService.deleteStudent(studentToDelete.id);
      setShowDeleteConfirm(false);
      setStudentToDelete(null);
      showSuccess(`Student "${studentToDelete.full_name}" deleted successfully`);
      fetchStudents();
    } catch (err) {
      console.error('Error deleting student:', err);
      const errorMessage = formatErrorMessage(err);
      showError(errorMessage);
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

  const validateForm = () => {
    const errors = {};

    if (!formData.student_id.trim()) {
      errors.student_id = 'Student ID is required';
    }

    if (!formData.full_name.trim()) {
      errors.full_name = 'Full name is required';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Invalid email format';
    }

    if (!formData.phone_number.trim()) {
      errors.phone_number = 'Phone number is required';
    }

    if (!formData.enrollment_year) {
      errors.enrollment_year = 'Enrollment year is required';
    } else if (formData.enrollment_year < 2000 || formData.enrollment_year > 2100) {
      errors.enrollment_year = 'Enrollment year must be between 2000 and 2100';
    }

    if (!formData.program.trim()) {
      errors.program = 'Program is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (currentStudent) {
        await studentService.updateStudent(currentStudent.id, formData);
        showSuccess('Student updated successfully');
      } else {
        await studentService.createStudent(formData);
        showSuccess('Student created successfully');
      }
      setShowModal(false);
      fetchStudents();
    } catch (err) {
      console.error('Error saving student:', err);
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

  // Pagination logic
  const indexOfLastStudent = currentPage * studentsPerPage;
  const indexOfFirstStudent = indexOfLastStudent - studentsPerPage;
  const currentStudents = filteredStudents.slice(indexOfFirstStudent, indexOfLastStudent);
  const totalPages = Math.ceil(filteredStudents.length / studentsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading students..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-4xl font-bold text-jpcs-gray-dark">Students</h1>
          <p className="text-jpcs-gray mt-1">Manage student records and information</p>
        </div>
        <button
          onClick={handleAddStudent}
          className="bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue hover:from-jpcs-blue hover:to-jpcs-blue-light text-white px-6 py-3 rounded-xl flex items-center gap-2 shadow-tech hover:shadow-xl transition-all duration-200 transform hover:-translate-y-0.5 font-semibold"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Student
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-lg">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {error}
          </div>
        </div>
      )}

      {/* Search and Filter Bar */}
      <div className="bg-white rounded-2xl shadow-tech p-6 border border-jpcs-blue-100">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search Input */}
          <div className="md:col-span-2 relative">
            <input
              type="text"
              placeholder="Search by name, student ID, or email..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full pl-12 pr-4 py-4 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all text-jpcs-gray-dark placeholder-jpcs-gray-light"
            />
            <svg
              className="absolute left-4 top-5 w-6 h-6 text-jpcs-blue"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-4 top-5 text-gray-400 hover:text-gray-600"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </button>
            )}
          </div>

          {/* Year Level Filter */}
          <div>
            <select
              value={filterYearLevel}
              onChange={(e) => setFilterYearLevel(e.target.value)}
              className="w-full px-4 py-4 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all text-jpcs-gray-dark bg-white"
            >
              <option value="">All Year Levels</option>
              {yearLevelOptions.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Clear Filters Button */}
        {(searchTerm || filterYearLevel) && (
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setFilterYearLevel('');
              }}
              className="text-sm text-jpcs-blue hover:text-jpcs-blue-dark font-semibold flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl shadow-tech overflow-hidden border border-jpcs-blue-100">
        <StudentTable
          students={currentStudents}
          onEdit={handleEditStudent}
          onDelete={handleDeleteStudent}
        />
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded-lg border-2 border-jpcs-blue text-jpcs-blue-dark font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-jpcs-blue hover:text-white transition-all"
          >
            Previous
          </button>
          {[...Array(totalPages)].map((_, index) => (
            <button
              key={index + 1}
              onClick={() => handlePageChange(index + 1)}
              className={`px-4 py-2 rounded-lg border-2 font-semibold transition-all ${
                currentPage === index + 1
                  ? 'bg-jpcs-blue text-white border-jpcs-blue shadow-tech'
                  : 'border-jpcs-gray-200 text-jpcs-gray-dark hover:border-jpcs-blue hover:text-jpcs-blue'
              }`}
            >
              {index + 1}
            </button>
          ))}
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded-lg border-2 border-jpcs-blue text-jpcs-blue-dark font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-jpcs-blue hover:text-white transition-all"
          >
            Next
          </button>
        </div>
      )}

      {/* Add/Edit Student Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-tech border border-jpcs-blue-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-jpcs-blue rounded-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-jpcs-gray-dark">
                {currentStudent ? 'Edit Student' : 'Add New Student'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                  Student ID *
                </label>
                <input
                  type="text"
                  name="student_id"
                  value={formData.student_id}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                  placeholder="e.g., 2024-001"
                />
                {formErrors.student_id && (
                  <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.student_id}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                  placeholder="e.g., Juan Dela Cruz"
                />
                {formErrors.full_name && (
                  <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.full_name}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                  placeholder="e.g., student@jpcs.edu.ph"
                />
                {formErrors.email && (
                  <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                  Phone Number *
                </label>
                <input
                  type="text"
                  name="phone_number"
                  value={formData.phone_number}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                  placeholder="e.g., 09123456789"
                />
                {formErrors.phone_number && (
                  <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.phone_number}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                  Enrollment Year *
                </label>
                <input
                  type="number"
                  name="enrollment_year"
                  value={formData.enrollment_year}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                  placeholder="e.g., 2024"
                />
                {formErrors.enrollment_year && (
                  <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.enrollment_year}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                  Year Level *
                </label>
                <select
                  name="year_level"
                  value={formData.year_level}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all bg-white text-jpcs-gray-dark"
                >
                  {yearLevelOptions.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
                {formErrors.year_level && (
                  <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.year_level}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-jpcs-gray-dark mb-2">
                  Program *
                </label>
                <input
                  type="text"
                  name="program"
                  value={formData.program}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border-2 border-jpcs-blue-100 rounded-xl focus:ring-2 focus:ring-jpcs-blue focus:border-jpcs-blue transition-all"
                  placeholder="e.g., Bachelor of Science in Information Technology"
                />
                {formErrors.program && (
                  <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.program}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-8">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={isSubmitting}
                  className="px-6 py-3 border-2 border-jpcs-gray-200 text-jpcs-gray-dark rounded-xl hover:bg-jpcs-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-3 bg-gradient-to-r from-jpcs-blue-dark to-jpcs-blue text-white rounded-xl hover:from-jpcs-blue hover:to-jpcs-blue-light disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed flex items-center gap-2 font-semibold shadow-tech hover:shadow-xl transition-all"
                >
                  {isSubmitting && <LoadingSpinner size="sm" />}
                  {isSubmitting ? 'Saving...' : currentStudent ? 'Update Student' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-red-100 rounded-xl">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Confirm Delete</h2>
            </div>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Are you sure you want to delete student{' '}
              <span className="font-bold text-jpcs-gray-dark">{studentToDelete?.full_name}</span>? This action
              cannot be undone and all related data will be permanently removed.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 font-semibold shadow-lg hover:shadow-xl transition-all"
              >
                Delete Student
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentsList;
