/**
 * Test setup — mocks Electron's `app` module so database.ts can run
 * outside of an actual Electron process.
 */
import { vi } from 'vitest';
import path from 'path';
import os from 'os';
import fs from 'fs';

// Create a temp directory for test databases
const testDataDir = path.join(os.tmpdir(), 'sheetsync-tests');
if (!fs.existsSync(testDataDir)) {
  fs.mkdirSync(testDataDir, { recursive: true });
}

// Mock Electron's app module
vi.mock('electron', () => ({
  app: {
    getPath: (name: string) => {
      if (name === 'userData') return testDataDir;
      return testDataDir;
    },
  },
  BrowserWindow: {
    getFocusedWindow: vi.fn(),
    getAllWindows: vi.fn(() => []),
  },
  ipcMain: {
    handle: vi.fn(),
  },
  ipcRenderer: {
    invoke: vi.fn(),
  },
  dialog: {
    showOpenDialog: vi.fn(),
    showSaveDialog: vi.fn(),
  },
  contextBridge: {
    exposeInMainWorld: vi.fn(),
  },
}));
