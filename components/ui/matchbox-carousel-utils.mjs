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

/** Signed place of an item relative to the selected item. */
export function signedOffset(itemIndex, activeIndex, itemCount) {
  if (itemCount < 1) return 0;
  const half = Math.floor((itemCount - 1) / 2);
  const raw = mod(itemIndex - activeIndex, itemCount);
  return raw > itemCount - 1 - half ? raw - itemCount : raw;
}

/**
 * True only when this item crosses the outer edge of the displayed circular row.
 * The expected offset delta follows the selected item's actual movement (including
 * accumulated requests), so crossing offset zero is not mistaken for wrapping.
 */
export function hasWrapped(itemIndex, fromIndex, toIndex, itemCount, movementSteps) {
  if (itemCount < 2 || fromIndex === toIndex) return false;
  const forward = mod(toIndex - fromIndex, itemCount);
  const shortestSteps = forward <= itemCount / 2 ? forward : forward - itemCount;
  const steps = Number.isInteger(movementSteps) && mod(fromIndex + movementSteps, itemCount) === mod(toIndex, itemCount)
    ? movementSteps
    : shortestSteps;
  const previousOffset = signedOffset(itemIndex, fromIndex, itemCount);
  const nextOffset = signedOffset(itemIndex, toIndex, itemCount);
  return nextOffset - previousOffset !== -steps;
}

const shortestSteps = (fromIndex, toIndex, direction, itemCount) => {
  const forward = mod(toIndex - fromIndex, itemCount);
  if (forward === 0) return 0;
  if (forward * 2 < itemCount) return forward;
  if (forward * 2 > itemCount) return forward - itemCount;
  return Math.sign(direction) < 0 ? -forward : forward;
};

/**
 * Keep one pending destination while preserving ordered user intent. Autoplay
 * never replaces pending work; direct selection replaces prior intent; later
 * relative inputs build on the pending user destination.
 */
export function queueNavigation(pending, currentIndex, direction, targetIndex, source, itemCount) {
  if (itemCount < 2) return null;
  if (source === "autoplay" && pending) return pending;

  let steps;
  if (source === "user" && targetIndex !== undefined) {
    steps = shortestSteps(currentIndex, targetIndex, direction, itemCount);
  } else if (source === "user" && pending?.source === "user") {
    steps = pending.steps + Math.sign(direction);
  } else {
    steps = Math.sign(direction);
  }
  const remainder = Math.abs(steps) % itemCount;
  steps = Math.sign(steps) * remainder;
  return { target: mod(currentIndex + steps, itemCount), steps, source };
}

/** User navigation remains valid; autoplay runs only while rotation is eligible. */
export function shouldRunNavigation(request, autoplayAllowed) {
  return request?.source === "user" || (request?.source === "autoplay" && autoplayAllowed);
}
