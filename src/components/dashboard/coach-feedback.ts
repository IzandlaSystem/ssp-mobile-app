const ISO_UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

type DatedFeedback = { readonly createdAt: string };

function isValidIsoTimestamp(value: string): boolean {
  if (!ISO_UTC_TIMESTAMP.test(value)) return false;

  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

export function areFeedbackDatesNewestFirst(
  entries: readonly DatedFeedback[],
): boolean {
  return entries.every(
    ({ createdAt }, index) =>
      isValidIsoTimestamp(createdAt) &&
      (index === 0 || createdAt < entries[index - 1].createdAt),
  );
}

export function formatFeedbackDate(createdAt: string): string {
  const date = new Date(createdAt);

  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
