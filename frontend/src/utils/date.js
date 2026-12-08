const clinicTimeZone = import.meta.env.VITE_CLINIC_TIME_ZONE || "Asia/Kolkata";

export function getClinicDate(date = new Date(), timeZone = import.meta.env.VITE_CLINIC_TIME_ZONE || "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}
