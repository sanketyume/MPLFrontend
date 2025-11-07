// Suppress expected development-only errors
const originalError = console.error;
const originalWarn = console.warn;

console.error = (...args) => {
  // Filter out HMR WebSocket errors (development only)
  const msg = args[0]?.toString() || '';
  if (
    msg.includes('WebSocket connection') ||
    msg.includes('WebSocket is closed before the connection') ||
    msg.includes('Dashboard WebSocket') ||
    msg.includes('A listener indicated an asynchronous response')
  ) {
    return; // Suppress these errors
  }
  originalError.apply(console, args);
};

console.warn = (...args) => {
  // Filter out expected warnings
  const msg = args[0]?.toString() || '';
  if (
    msg.includes('cdn.tailwindcss.com should not be used in production')
  ) {
    return; // Suppress this warning
  }
  originalWarn.apply(console, args);
};

export {};
