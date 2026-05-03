export interface ApiResponseBody<T> {
  success: boolean;
  message: string;
  data?: T;
}

export const apiResponse = <T>(message: string, data?: T): ApiResponseBody<T> => ({
  success: true,
  message,
  data
});
