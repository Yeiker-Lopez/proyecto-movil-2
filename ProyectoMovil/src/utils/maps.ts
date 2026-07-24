import { Linking, Platform } from "react-native";

export const MANTA_DEFAULT = {
  latitude: -0.96212,
  longitude: -80.71289,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export function openInGoogleMaps(
  latitude?: number,
  longitude?: number,
  address?: string,
) {
  const query =
    latitude != null && longitude != null
      ? `${latitude},${longitude}`
      : encodeURIComponent(`${address ?? ""}, Manta, Ecuador`);

  const url = Platform.select({
    ios: `maps://?q=${query}`,
    android: `geo:${latitude ?? 0},${longitude ?? 0}?q=${query}`,
    default: `https://www.google.com/maps/search/?api=1&query=${query}`,
  });

  Linking.openURL(url ?? `https://www.google.com/maps/search/?api=1&query=${query}`);
}

export function buildGoogleCalendarUrl(input: {
  title: string;
  date: string;
  time?: string;
  location?: string;
  details?: string;
}) {
  const start = parseEventDateTime(input.date, input.time?.split("-")[0]?.trim());
  const end = parseEventDateTime(
    input.date,
    input.time?.split("-")[1]?.trim() ?? input.time?.split("-")[0]?.trim(),
    2,
  );
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${formatCalendarDate(start)}/${formatCalendarDate(end)}`,
    details: input.details ?? "",
    location: input.location ?? "Manta, Ecuador",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function parseEventDateTime(dateStr: string, timeStr?: string, hoursOffset = 0) {
  const [year, month, day] = dateStr.split("-").map(Number);
  let hours = 19;
  let minutes = 0;
  if (timeStr) {
    const [h, m] = timeStr.replace(/\s/g, "").split(":");
    hours = Number(h) || 19;
    minutes = Number(m) || 0;
  }
  const date = new Date(year, (month || 1) - 1, day || 1, hours + hoursOffset, minutes);
  return date;
}

function formatCalendarDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}
