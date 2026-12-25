import { useSyncExternalStore } from "react";
import { getState, subscribe } from "./store.ts";

export const useStore = () => useSyncExternalStore(subscribe, getState);
