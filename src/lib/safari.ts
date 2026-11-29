export function isSafari(userAgent: string) {
  // Chromium also includes AppleWebKit and Safari tokens.
  return /AppleWebKit\/[\d.]+ \(KHTML, like Gecko\) Version\/[\d.]+ (?:Mobile\/[\w.]+ )?Safari\/[\d.]+$/.test(userAgent)
}
