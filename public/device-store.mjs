// Optional copy of the progress file in this browser. Nothing is written until the
// learner turns "Remember me on this device" on, and turning it off removes the copy.
export const DEVICE_KEY = 'nyayas-progress';

// Reading `localStorage` itself can throw when a browser blocks site data, so callers
// pass a function instead of the storage object.
export function createDeviceStore(getStorage) {
  let mine = null; // the text this tab last wrote or opened; null when not remembering
  const attempt = (action, fallback) => {
    try {
      return action(getStorage());
    } catch {
      return fallback;
    }
  };
  return {
    available: () => attempt((storage) => (storage.getItem(DEVICE_KEY), true), false),
    read: () => attempt((storage) => storage.getItem(DEVICE_KEY), null),
    remembering: () => mine !== null,
    // Starts saving, replacing any copy that is there.
    start(text) {
      const saved = attempt((storage) => (storage.setItem(DEVICE_KEY, text), true), false);
      mine = saved ? text : null;
      return saved;
    },
    // Continues from the copy that is already there.
    resume(text) {
      mine = text;
    },
    // 'off' | 'saved' | 'changed' (another tab replaced or deleted the copy) | 'failed'
    update(text) {
      if (mine === null) return 'off';
      const current = attempt((storage) => ({ text: storage.getItem(DEVICE_KEY) }), null);
      if (current && current.text !== mine) {
        mine = null;
        return 'changed';
      }
      if (!attempt((storage) => (storage.setItem(DEVICE_KEY, text), true), false)) return 'failed';
      mine = text;
      return 'saved';
    },
    // Ends saving from this tab and leaves the copy for next time.
    stop() {
      mine = null;
    },
    remove() {
      mine = null;
      return attempt((storage) => (storage.removeItem(DEVICE_KEY), true), false);
    },
  };
}
