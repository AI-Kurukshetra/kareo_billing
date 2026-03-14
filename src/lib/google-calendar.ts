type GoogleCalendarEvent = {
  title: string;
  startAt: string;
  endAt: string;
  description?: string;
  location?: string;
};

function formatGoogleDateTime(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function buildGoogleCalendarUrl({
  title,
  startAt,
  endAt,
  description,
  location,
}: GoogleCalendarEvent) {
  const searchParams = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${formatGoogleDateTime(startAt)}/${formatGoogleDateTime(endAt)}`,
  });

  if (description) {
    searchParams.set("details", description);
  }

  if (location) {
    searchParams.set("location", location);
  }

  return `https://calendar.google.com/calendar/render?${searchParams.toString()}`;
}
