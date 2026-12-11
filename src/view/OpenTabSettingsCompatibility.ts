import type { App, Events, Plugin } from "obsidian";
import { VIEW_TYPE_THREAD } from "./FloorThreadView";

interface PluginManager {
  getPlugin?: (id: string) => { readonly pluginDefaultViewTypes?: unknown } | null;
  on?: Events["on"];
}

export function installOpenTabSettingsCompatibility(plugin: Plugin): void {
  const manager = (plugin.app as App & { plugins?: PluginManager }).plugins;
  if (typeof manager?.getPlugin !== "function") return;

  let registeredTypes: Set<unknown> | undefined;
  let unloaded = false;
  const registerViewType = () => {
    if (unloaded) return;

    // Register Floor Notes' file view for both loaded and deferred tabs.
    // Open Tab Settings can match the registered type before loading a view.
    const types = manager.getPlugin?.("open-tab-settings")?.pluginDefaultViewTypes;
    if (types === registeredTypes) return;

    registeredTypes?.delete(VIEW_TYPE_THREAD);
    registeredTypes = undefined;
    if (types instanceof Set && !types.has(VIEW_TYPE_THREAD)) {
      types.add(VIEW_TYPE_THREAD);
      registeredTypes = types;
    }
  };

  plugin.register(() => {
    unloaded = true;
    registeredTypes?.delete(VIEW_TYPE_THREAD);
  });
  registerViewType();
  plugin.app.workspace.onLayoutReady(registerViewType);
  if (typeof manager.on === "function") {
    plugin.registerEvent(manager.on("changed", registerViewType));
  }
}
