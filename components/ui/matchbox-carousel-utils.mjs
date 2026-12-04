/**
 * The carousel deliberately accepts the portable hex subset for `tint` so text
 * contrast and sleeve shading can be calculated consistently during SSR.
 */
export function normalizeTint(value, fallback) {
  if (typeof value !== "string") return fallback;
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return fallback;
  const digits = match[1].length === 3 ? [...match[1]].map((digit) => digit + digit).join("") : match[1];
  return `#${digits.toUpperCase()}`;
}

/** Choose whichever of near-black and near-white has higher WCAG contrast. */
export function readable(hex) {
  const normalized = normalizeTint(hex, "#000000");
  const value = Number.parseInt(normalized.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  const foregroundLuminance = (color) => {
    const parsed = Number.parseInt(color.slice(1), 16);
    const values = [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255].map((channel) => {
      const srgb = channel / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
  };
  const darkLuminance = foregroundLuminance("#1E1B18");
  const lightLuminance = foregroundLuminance("#FBF8F3");
  const darkContrast = (luminance + 0.05) / (darkLuminance + 0.05);
  const lightContrast = (lightLuminance + 0.05) / (luminance + 0.05);
  return darkContrast >= lightContrast ? "#1E1B18" : "#FBF8F3";
}

/** Lighten (positive) or darken (negative) a normalized hex colour. */
export function shade(hex, amount) {
  const normalized = normalizeTint(hex, null);
  if (!normalized) return hex;
  const value = Number.parseInt(normalized.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) =>
    Math.round(Math.max(0, Math.min(255, amount >= 0 ? channel + (255 - channel) * amount : channel * (1 + amount))))
  );
  return `rgb(${channels[0]}, ${channels[1]}, ${channels[2]})`;
}

const mod = (value, length) => ((value % length) + length) % length;

/** True only when an item crosses the circular seam, not for ordinary multi-step moves. */
export function hasWrapped(itemIndex, fromIndex, toIndex, itemCount) {
  if (itemCount < 2 || fromIndex === toIndex) return false;
  const half = Math.floor((itemCount - 1) / 2);
  const wrapCount = (index, activeIndex) => {
    const raw = mod(index - activeIndex, itemCount);
    const signed = raw > itemCount - 1 - half ? raw - itemCount : raw;
    return (raw - signed) / itemCount;
  };
  return wrapCount(itemIndex, fromIndex) !== wrapCount(itemIndex, toIndex);
}
