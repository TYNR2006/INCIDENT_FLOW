import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.response?.status >= 500) {
    return 'Cannot reach the backend API or database. Ensure the server is running on port 5000 with a valid MONGODB_URI in server/.env.';
  }
  return error?.message || fallback;
};
