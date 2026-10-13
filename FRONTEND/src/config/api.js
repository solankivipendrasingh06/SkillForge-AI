// API base URL configuration: supports VITE_API_URL environment variable for deployment (Render, Vercel, etc.)
// Defaults to http://localhost:3001 for local development
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default API_BASE_URL;
