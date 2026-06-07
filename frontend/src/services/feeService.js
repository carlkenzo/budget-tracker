import api from './api';

const feeService = {
  getAllFees: async () => {
    const response = await api.get('/fees/');
    // Handle paginated response from Django REST Framework
    return response.data.results || response.data;
  },

  getFeesByYear: async (year) => {
    const response = await api.get(`/fees/?year=${year}`);
    // Handle paginated response from Django REST Framework
    return response.data.results || response.data;
  },

  createFee: async (data) => {
    const response = await api.post('/fees/', data);
    return response.data;
  },

  updateFee: async (id, data) => {
    const response = await api.put(`/fees/${id}/`, data);
    return response.data;
  },

  deleteFee: async (id) => {
    const response = await api.delete(`/fees/${id}/`);
    return response.data;
  },
};

export default feeService;
