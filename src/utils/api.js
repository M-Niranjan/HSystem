export const getApiUrl = () => {
  const hostname = typeof window !== 'undefined' && window.location ? window.location.hostname : 'localhost';
  return `http://${hostname}:8088/api`;
};
