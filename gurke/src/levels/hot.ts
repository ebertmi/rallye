// Kleine Ereignis-Liste: meldet, dass Level-Daten live neu geladen wurden (nur Dev-Server, HMR)
type LevelsListener = (error?: Error) => void;

const listeners: LevelsListener[] = [];

export function onLevelsChanged(listener: LevelsListener): void {
  listeners.push(listener);
}

export function emitLevelsChanged(error?: Error): void {
  listeners.forEach((listener) => listener(error));
}
