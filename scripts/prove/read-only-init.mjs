/** Injected into every page in read-only (before / non-localhost) phases. */
export const READ_ONLY_INIT_SCRIPT = () => {
  const log = (msg) => {
    try {
      const w = window;
      w.__proveBlockedActions = w.__proveBlockedActions || [];
      w.__proveBlockedActions.push(msg);
    } catch {
      /* */
    }
  };
  const deny = (name) => {
    log(`read-only: ${name}`);
    throw new Error(`prove read-only: ${name} blocked`);
  };
  // @ts-expect-error harden globals
  window.WebSocket = function WebSocketBlocked() {
    deny("WebSocket");
  };
  // @ts-expect-error harden globals
  window.SharedWorker = function SharedWorkerBlocked() {
    deny("SharedWorker");
  };
  // @ts-expect-error harden globals
  window.Worker = function WorkerBlocked() {
    deny("Worker");
  };
  // @ts-expect-error harden globals
  window.EventSource = function EventSourceBlocked() {
    deny("EventSource");
  };
  if (navigator.sendBeacon) {
    navigator.sendBeacon = () => {
      log("read-only: sendBeacon");
      return false;
    };
  }
  HTMLFormElement.prototype.submit = function submitBlocked() {
    log("read-only: form.submit()");
  };
  HTMLFormElement.prototype.requestSubmit = function requestSubmitBlocked() {
    log("read-only: form.requestSubmit()");
  };
  document.addEventListener(
    "submit",
    (e) => {
      log("read-only: form submit event");
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
};