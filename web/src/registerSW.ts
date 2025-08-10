import { registerSW } from "virtual:pwa-register";

export const updateSW = registerSW({
  immediate: true,
  onNeedRefresh: () => {
    console.log("SW needs refresh");
  },
  onOfflineReady: () => {
    console.log("App ready to work offline");
  },
});
