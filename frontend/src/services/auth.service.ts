import { axiosInstance } from '../lib/axios';

export const authService = {
  login: async (payload: any) => {
    // Backend expects application/json (or OAuth2 form, but our previous tests used json_data: {email, password}!)
    // Yes, in our previous python tests, we called: request_json(..., "POST", {email, password})
    const response = await axiosInstance.post('/auth/login', payload);
    return response.data;
  },
  register: async (payload: any) => {
    const response = await axiosInstance.post('/users/', payload);
    return response.data;
  },
};
