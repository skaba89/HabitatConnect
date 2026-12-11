"use client";

import { useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

function getClientSnapshot() {
  return Date.now();
}

function getServerSnapshot() {
  return 0;
}

/** Client clock without impure render / setState-in-effect. SSR snapshot is 0. */
export function useNowMs() {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
