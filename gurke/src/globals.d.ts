// Browser-Sonderfelder und das globale TRACKER (klassisches Skript tracker.js)
declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
    __game: any;
    __god: any;
    __werkstatt: any;
    __logViews: any;
  }
  interface Document {
    webkitFullscreenElement: any;
    webkitFullscreenEnabled: any;
    webkitExitFullscreen: any;
  }
  interface HTMLElement {
    webkitRequestFullscreen: any;
  }
  interface Navigator {
    standalone: any;
    audioSession: any;
  }
  interface ScreenOrientation {
    lock: any;
  }
  const TRACKER: any;
}
export {};
