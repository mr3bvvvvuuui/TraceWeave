/**
 * Node --test setup: installs jsdom globals and a TS/TSX loader with a controllable
 * @tauri-apps/api/core mock so components can be exercised without a Tauri host.
 */
import { register } from "node:module";
import { createJsdomGlobals } from "./jsdom-setup.mjs";

createJsdomGlobals();
register("./ts-loader.mjs", import.meta.url);
