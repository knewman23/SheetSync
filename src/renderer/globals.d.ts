import type { SheetSyncAPI } from '../main/preload';

declare global {
  interface Window {
    api: SheetSyncAPI;
  }
}
