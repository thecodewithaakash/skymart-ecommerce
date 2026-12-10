import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";
let accessToken = null;
let refreshRequest = null;

export const api = axios.create({
  baseURL,
  withCredentials: true,
});

export function setApiAccessToken(token) {
  accessToken = token;
}

export function refreshAccessToken() {
  if (!refreshRequest) {
    refreshRequest = axios
      .post(`${baseURL}/auth/refresh`, {}, { withCredentials: true })
      .then(({ data }) => {
        if (!data?.accessToken) {
          throw new Error("The refresh response did not include an access token.");
        }

        setApiAccessToken(data.accessToken);
        return data.accessToken;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }

  return refreshRequest;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const isAuthRequest = /\/auth\/(login|register|refresh)$/.test(
      request?.url || "",
    );

    if (
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      isAuthRequest
    ) {
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      const token = await refreshAccessToken();
      request.headers = request.headers || {};
      request.headers.Authorization = `Bearer ${token}`;
      return api(request);
    } catch (refreshError) {
      setApiAccessToken(null);
      window.dispatchEvent(new Event("skymart:session-expired"));
      return Promise.reject(refreshError);
    }
  },
);

export function getErrorMessage(error) {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length) {
    return data.errors.map((item) => item.message).join(" ");
  }
  return (
    data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}
