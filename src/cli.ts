#!/usr/bin/env node
import { createElement } from "react";
import { render } from "ink";
import { App } from "./app.js";
import { findCollection } from "./discovery/findCollection.js";
import { openCollectionAction } from "./state/actions.js";

async function main() {
  const root = await findCollection(process.cwd());
  if (root) await openCollectionAction(root);
  render(createElement(App));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
