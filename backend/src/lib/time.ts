/** Utilitas tanggal/waktu zona Asia/Jakarta (UTC+7). */

const TZ = "Asia/Jakarta";

export interface JakartaParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** "HH:MM" */
  time: string;
  /** "YYYY-MM-DD" */
  date: string;
}

export function jakartaParts(d = new Date()): JakartaParts {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) =>
    Number(parts.find((p) => p.type === t)?.value ?? 0);
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = get("hour");
  const minute = get("minute");
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    year,
    month,
    day,
    hour,
    minute,
    time: `${pad(hour)}:${pad(minute)}`,
    date: `${year}-${pad(month)}-${pad(day)}`,
  };
}

/** Awal hari (00:00 WIB) dari tanggal "YYYY-MM-DD" sebagai Date UTC. */
export function jakartaDayStartUTC(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00+07:00`);
}

/** Tambah n hari ke tanggal "YYYY-MM-DD" (berbasis kalender Jakarta). */
export function addDays(dateStr: string, n: number): string {
  const d = jakartaDayStartUTC(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return jakartaParts(d).date;
}

/** Tanggal "YYYY-MM-DD" (Jakarta) dari sebuah nilai timestamptz. */
export function jakartaDateOf(value: string | Date): string {
  return jakartaParts(new Date(value)).date;
}

/** Label hari singkat id-ID, mis. "Sen", "Sel". */
export function jakartaWeekdayShort(dateStr: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    weekday: "short",
  }).format(jakartaDayStartUTC(dateStr));
}

/** Nomor hari ISO (1 = Senin .. 7 = Minggu) untuk tanggal "YYYY-MM-DD" (Jakarta). */
export function jakartaWeekdayISO(dateStr: string): number {
  const utcDay = jakartaDayStartUTC(dateStr).getUTCDay(); // 0 = Minggu .. 6 = Sabtu
  return utcDay === 0 ? 7 : utcDay;
}

/** Menit sejak 00:00 dari "HH:MM". */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
