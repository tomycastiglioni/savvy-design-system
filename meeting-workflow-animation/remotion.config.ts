/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import fs from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// Claude Code cloud containers can't download Remotion's Chrome Headless Shell,
// but ship a Playwright one (its folder name carries a version that changes
// between containers). Use it when present; elsewhere Remotion downloads its own.
const PW = "/opt/pw-browsers";
const cloudHeadlessShell = [
  ...(fs.existsSync(PW) ? fs.readdirSync(PW) : [])
    .filter((d) => d.startsWith("chromium_headless_shell-"))
    .sort()
    .reverse()
    .flatMap((d) => [`${PW}/${d}/chrome-headless-shell-linux64/chrome-headless-shell`, `${PW}/${d}/chrome-linux/headless_shell`]),
  `${PW}/headless_shell_as_downloaded/chrome-headless-shell`,
].find((p) => fs.existsSync(p));
if (cloudHeadlessShell) {
  Config.setBrowserExecutable(cloudHeadlessShell);
}
