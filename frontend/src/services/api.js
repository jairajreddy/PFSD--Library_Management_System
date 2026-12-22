import axios from 'axios';

export const api = axios.create({
  baseURL: '/api/',
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
});

export function errorMessage(error) {
  const data = error.response?.data;
  if (typeof data?.detail === 'string') return data.detail;
  if (data && typeof data === 'object') {
    return Object.entries(data).map(([field, messages]) => `${field.replaceAll('_', ' ')}: ${messages}`).join(' ');
  }
  return 'The request failed. Check that the Django server is running and try again.';
}
