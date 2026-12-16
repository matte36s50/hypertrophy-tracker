// Calendar file with two daily repeating reminders for snore training.
// GET /snore/reminders?first=08:00&second=21:00&start=20261216
//
// Times are "floating" (no time zone), so the phone treats them as local time
// wherever you are. Opening the file on an iPhone offers "Add All" to Calendar.
export const dynamic = "force-dynamic";

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE = /^\d{8}$/;

function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function GET(request: Request) {
  const url = new URL(request.url);
  const first = url.searchParams.get("first") ?? "";
  const second = url.searchParams.get("second") ?? "";
  const start = url.searchParams.get("start") ?? "";
  if (!TIME.test(first) || !TIME.test(second) || !DATE.test(start)) {
    return new Response("Expected first=HH:MM, second=HH:MM and start=YYYYMMDD.", {
      status: 400,
    });
  }

  const link = `${url.origin}/snore`;
  const stamp = utcStamp(new Date());
  const event = (n: 1 | 2, hhmm: string) => [
    "BEGIN:VEVENT",
    `UID:snore-training-${n}-${start}@hypertrophy-tracker`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}T${hhmm.replace(":", "")}00`,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:Snore training: session ${n}`,
    `DESCRIPTION:Keep your streak going. Open ${link}`,
    `URL:${link}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:Snore training: session ${n}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
  ];

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hypertrophy Tracker//Snore training//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...event(1, first),
    ...event(2, second),
    "END:VCALENDAR",
  ];

  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="snore-training.ics"',
      "Cache-Control": "no-store",
    },
  });
}
