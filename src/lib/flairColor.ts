export const DEFAULT_FLAIR_COLOR = '#e2eee7';

export const isValidFlairColor = (color: string): boolean =>
  /^#[\da-f]{6}$/i.test(color);

export const getFlairTextColor = (color: string): string => {
  if (!isValidFlairColor(color)) return '#15583a';

  const channels = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(color.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  const whiteContrast = 1.05 / (luminance + 0.05);
  const darkContrast = (luminance + 0.05) / 0.05;

  return whiteContrast > darkContrast ? '#fff' : '#111';
};
