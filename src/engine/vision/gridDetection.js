import { otsuThreshold } from './otsu.js';
import { WARP_SIZE } from './warp.js';

function interpolate(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// Locate the centre of each perimeter stroke, including strokes clipped by the image edge.
export function autoCropCorners({ width, height, data }) {
  const frame = [[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]];
  if (!data) return frame;
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = Math.round(0.299 * data[4*i] + 0.587 * data[4*i+1] + 0.114 * data[4*i+2]);
  }
  const sample = [];
  const stride = Math.max(1, Math.ceil(Math.max(width, height) / 128));
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) sample.push(gray[y * width + x]);
  }
  const threshold = otsuThreshold(sample);
  // Walls occupy less of the image than passages and margins.
  const darkWalls = sample.filter(v => v <= threshold).length < sample.length / 2;
  const isWall = v => darkWalls ? v <= threshold : v > threshold;

  // The four diagonal extrema of the wall pixels approximate the outside corners.
  const corners = frame.map(p => [...p]);
  let minSum = Infinity, maxSum = -Infinity, minDiff = Infinity, maxDiff = -Infinity;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isWall(gray[y * width + x])) continue;
      const sum = x + y, diff = x - y;
      if (sum < minSum) { minSum = sum; corners[0] = [x, y]; }
      if (diff > maxDiff) { maxDiff = diff; corners[1] = [x, y]; }
      if (sum > maxSum) { maxSum = sum; corners[2] = [x, y]; }
      if (diff < minDiff) { minDiff = diff; corners[3] = [x, y]; }
    }
  }
  if (minSum >= maxSum || minDiff >= maxDiff) return frame;

  // Probe inward along each side. The median ignores interior walls joined to the border.
  const insets = corners.map((corner, i) => {
    const widths = [];
    for (let j = 1; j < 48; j++) {
      const start = interpolate(corner, corners[(i + 1) % 4], j / 48);
      const end = interpolate(corners[(i + 3) % 4], corners[(i + 2) % 4], j / 48);
      const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
      for (let d = 0; d < length / 32; d++) {
        const [x, y] = interpolate(start, end, d / length);
        if (!isWall(gray[Math.round(y) * width + Math.round(x)])) {
          widths.push(Math.max(0, d - 1) / length);
          break;
        }
      }
    }
    widths.sort((a, b) => a - b);
    return (widths[Math.floor(widths.length / 2)] ?? 0) / 2;
  });
  const [top, right, bottom, left] = insets;
  return [[left, top], [1 - right, top], [1 - right, 1 - bottom], [left, 1 - bottom]].map(([u, v]) =>
    interpolate(interpolate(corners[0], corners[1], u), interpolate(corners[3], corners[2], u), v)
  );
}

// On the correct grid the lines contrast with the centres of the passages.
// On a 32-cell image, the putative centres of a 16-cell grid also land on walls.
export function detectGridSize(gray) {
  const rows = new Float64Array(WARP_SIZE);
  const cols = new Float64Array(WARP_SIZE);
  for (let y = 0; y < WARP_SIZE; y++) {
    for (let x = 0; x < WARP_SIZE; x++) {
      const value = gray[y * WARP_SIZE + x];
      rows[y] += value;
      cols[x] += value;
    }
  }
  function contrast(profile, size) {
    const pitch = WARP_SIZE / size;
    const radius = Math.round(pitch * 0.04);
    let difference = 0;
    for (let i = 1; i < size; i++) {
      for (let offset = -radius; offset <= radius; offset++) {
        const before = profile[Math.round((i - 0.5) * pitch) + offset];
        const after = profile[Math.round((i + 0.5) * pitch) + offset];
        difference += profile[i * pitch + offset] - (before + after) / 2;
      }
    }
    return Math.abs(difference) / ((size - 1) * (2 * radius + 1));
  }
  const score = size => contrast(rows, size) + contrast(cols, size);
  return score(32) > score(16) ? 32 : 16;
}
