function currentTimeSeconds() {
  return Math.floor(Date.now() / 1000);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function calcTTL(windowSeconds) {
  return windowSeconds * 1000;
}

function ttlUntil(resetTimeMs) {
  const now = Date.now();
  return Math.max(resetTimeMs - now, 0);
}

module.exports = {
  currentTimeSeconds,
  clamp,
  calcTTL,
  ttlUntil
};