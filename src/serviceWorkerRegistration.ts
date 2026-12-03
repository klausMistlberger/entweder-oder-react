export function register(): void {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register(
      `${import.meta.env.BASE_URL}service-worker.js`,
    );
  }
}
