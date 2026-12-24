/**
 * OneSignal REST auth header. New App API keys (os_v2_...) use the "Key"
 * scheme; legacy REST API keys use "Basic". Sending the wrong scheme returns
 * "Access denied. Please include an 'Authorization: ...' header".
 */
export const oneSignalAuth = (key: string | undefined | null): string => {
  const k = (key ?? "").trim();
  return k.startsWith("os_v2_") ? `Key ${k}` : `Basic ${k}`;
};
