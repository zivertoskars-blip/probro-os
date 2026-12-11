// PROBRO OS — router hooks, filled in by main.js (keeps views free of circular imports).
export const nav = {
  go: () => {},
  current: () => '',
  leaving: () => {}, // call right before opening another app, so PROBRO can reopen in the same place
};
