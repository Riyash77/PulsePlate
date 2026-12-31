// The server may run in UTC (as on Render), so campus times are converted explicitly.
const timeZone = 'Asia/Kolkata';

const formatTime = (date) =>
  date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone });

const minutesOfDay = (date) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone,
  }).formatToParts(date);
  const value = (type) => Number(parts.find((p) => p.type === type).value);
  return value('hour') * 60 + value('minute');
};

module.exports = { formatTime, minutesOfDay };