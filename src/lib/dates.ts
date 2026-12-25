// Always shown in Indian time, wherever the server happens to run.
const timeZone = 'Asia/Kolkata';

export function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString('en-IN', { dateStyle: 'long', timeZone });
}

export function formatTime(date: Date | string) {
  return new Date(date).toLocaleTimeString('en-IN', { timeStyle: 'short', timeZone });
}
