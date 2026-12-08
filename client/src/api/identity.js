import  api  from './client.js'; // same axios instance as your other API files

const unwrap = (response) => response.data?.data ?? response.data;

export const identityApi = {
  status: async () => unwrap(await api.get('/identity')),
  verify: async ({ type, number }) => unwrap(await api.post('/identity/verify', { type, number })),
};