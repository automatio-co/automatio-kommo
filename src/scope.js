/** What the parts below share. Nothing is put on the page's own window. */
const root = {
  AbortSignal: window.AbortSignal,
  crypto: window.crypto,
  navigator: window.navigator,
  fetch: window.fetch.bind(window),
  setTimeout: window.setTimeout.bind(window),
  clearTimeout: window.clearTimeout.bind(window),
  setInterval: window.setInterval.bind(window),
  clearInterval: window.clearInterval.bind(window),
};
