// Expo incorpora estas variables públicas al compilar la aplicación.
export const urls = {
  autenticacion: process.env.EXPO_PUBLIC_AUTH_API_URL || 'https://personal-autenticacion.onrender.com',
  gestion: process.env.EXPO_PUBLIC_GESTION_API_URL || 'https://personal-gestion.onrender.com',
  reportes: process.env.EXPO_PUBLIC_REPORTES_API_URL || 'https://personal-reportes.onrender.com',
};
