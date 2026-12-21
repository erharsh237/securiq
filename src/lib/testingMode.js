export function isTestingMode() {
  return (
    import.meta.env.DEV ||
    import.meta.env.VITE_TESTING_MODE === 'true' ||
    (typeof window !== 'undefined' && window.location.hostname === 'testing-98349829348.securiq.co')
  );
}
