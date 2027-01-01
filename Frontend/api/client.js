import axios from "axios";
import { Platform } from "react-native";
import * as SecureStore from '../utils/secureStore';
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
export const ORIGIN = process.env.EXPO_PUBLIC_ORIGIN;

const PRODUCTION_API_URL = "https://async-server.vercel.app";

const getBaseUrl = () => {
  // On web dev localhost, force localhost:8000 even if .env points to vercel (for testing).
  // Only web has window.location.
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location.hostname === "localhost" && API_BASE_URL?.includes("vercel.app")) {
    return "http://localhost:8000";
  }
  // Env vars can be missing from a build or OTA update: a released app must never call localhost
  return API_BASE_URL || (__DEV__ ? "http://localhost:8000" : PRODUCTION_API_URL);
};

/** @type {null | (() => Promise<void>)} */
let onSessionExpired = null;
/**
 * Called when the server rejects the stored token
 * @param {null | (() => Promise<void>)} handler
 */
export const setSessionExpiredHandler = (handler) => { onSessionExpired = handler; };

const client = axios.create({
  baseURL: getBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (e) {
    console.error("Error attaching auth token to request:", e);
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const token = await SecureStore.getItemAsync('authToken').catch(() => null);
      // Ignore failed logins, and late replies to a token that has since been replaced
      if (token && error.config?.headers?.Authorization === `Bearer ${token}`) {
        await onSessionExpired?.();
      }
    }
    return Promise.reject(error);
  }
);

export default client;
