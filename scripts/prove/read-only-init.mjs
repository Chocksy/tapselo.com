/** Injected into every page in read-only (before / non-localhost) phases. */
export const READ_ONLY_INIT_SCRIPT = () => {
  const deny = (name) => {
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
    navigator.sendBeacon = () => false;
  }
  HTMLFormElement.prototype.submit = function submitBlocked() {};
  HTMLFormElement.prototype.requestSubmit = function requestSubmitBlocked() {};
  document.addEventListener(
    "submit",
    (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
};