import axios from "axios";
import { AxiosRequestConfig } from "axios";

export const baseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://pdf-edition-v2-api-358187065914.asia-northeast1.run.app";

export const requestPost = async <T>(
  endpoint: string,
  body = {},
  options: AxiosRequestConfig = {}
): Promise<T> => {
  const url = `${baseUrl}${endpoint}`;
  try {
    const response = await axios.post(url, body, options);
    return response.data;
  } catch (error) {
    console.error("Error in POST request:", error);
    throw error;
  }
};
