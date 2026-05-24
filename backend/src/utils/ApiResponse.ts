export const ApiResponse = <T>(data: T, message = "OK") => ({
  success: true,
  message,
  data,
});
