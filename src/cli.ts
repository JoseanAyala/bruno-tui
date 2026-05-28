#!/usr/bin/env node
import { createElement } from "react";
import { render } from "ink";
import { App } from "./app.js";
import { parseArgs } from "./cli/argv.js";
import { findCollection } from "./discovery/findCollection.js";
import { openCollectionAction } from "./state/actions.js";
import { useStore } from "./state/store.js";
import { DiscoveryErrorScreen } from "./screens/DiscoveryErrorScreen.js";
import { logError } from "./util/log.js";

async function main() {
  const args = parseArgs(process.argv);
  let openErr: { path: string; message: string } | null = null;

  const target = args.path ?? (await findCollection(process.cwd()));
  if (target) {
    try {
      await openCollectionAction(target);
      if (args.env) useStore.getState().setActiveEnv(args.env);
    } catch (e) {
      const msg = (e as Error).message;
      openErr = { path: target, message: msg };
      await logError(`open collection failed: ${target}`, e);
    }
  }

  if (openErr) {
    render(createElement(DiscoveryErrorScreen, openErr));
    return;
  }
  render(createElement(App));
}

main().catch(async (err) => {
  await logError("fatal", err);
  console.error(err);
  process.exit(1);
});
