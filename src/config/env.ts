export const env = {
  /** Adveshta.Api base URL, no trailing slash. */
  apiUrl: (import.meta.env.VITE_API_URL ?? 'http://localhost:5174').replace(/\/$/, ''),
}
