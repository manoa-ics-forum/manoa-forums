const relativeTimeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

export const formatRelativePostDate = (date: Date, now = new Date()): string => {
  const differenceInSeconds = (date.getTime() - now.getTime()) / 1000;
  const absoluteDifference = Math.abs(differenceInSeconds);

  if (differenceInSeconds < 0 && absoluteDifference < 60) {
    return 'just now';
  }

  const units = [
    { name: 'year', seconds: 31_557_600 },
    { name: 'month', seconds: 2_629_800 },
    { name: 'day', seconds: 86_400 },
    { name: 'hour', seconds: 3_600 },
    { name: 'minute', seconds: 60 },
    { name: 'second', seconds: 1 },
  ] as const;
  const unit = units.find(({ seconds }) => absoluteDifference >= seconds) ?? units[units.length - 1];

  return relativeTimeFormatter.format(
    Math.round(differenceInSeconds / unit.seconds),
    unit.name,
  );
};

export const formatPostDateTitle = (date: Date): string =>
  new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'long',
    timeZone: 'UTC',
  }).format(date);
