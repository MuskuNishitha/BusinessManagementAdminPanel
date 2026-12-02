import axios from 'axios'

export const tokenKey = 'bm-admin.session'
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 12000,
})

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
})
export const money = paise => rupees.format(Math.trunc(paise / 100)) + '.' + String(Math.abs(paise % 100)).padStart(2, '0')

export const formatDate = value => new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeZone: 'Asia/Kolkata',
}).format(new Date(value))

export function errorMessage(error) {
  const response = error.response?.data
  if (Array.isArray(response?.data)) return response.data[0]?.message ?? response.message
  return response?.message ?? 'Could not reach the API. Check that it is running and try again.'
}
