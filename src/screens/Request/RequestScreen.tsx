/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Box, Text, useInput } from "ink";
import { useSelectedRequest } from "../../state/selectors.js";
import { MethodUrlBar } from "./MethodUrlBar.js";
import { RequestTabBar, REQUEST_TABS, type RequestTab } from "./RequestTabBar.js";
import { HeadersTab } from "./tabs/HeadersTab.js";
import { BodyTab } from "./tabs/BodyTab.js";
import { ParamsTab } from "./tabs/ParamsTab.js";
import { AuthTab } from "./tabs/AuthTab.js";
import { VarsTab } from "./tabs/VarsTab.js";

function pickMethod(model: any): string {
  return (model?.http?.method ?? model?.request?.method ?? model?.method ?? "GET")
    .toString()
    .toUpperCase();
}
function pickUrl(model: any): string {
  return model?.http?.url ?? model?.request?.url ?? model?.url ?? "";
}
function pickHeaders(model: any): { name: string; value: string }[] {
  const list = model?.headers ?? model?.request?.headers ?? [];
  return Array.isArray(list)
    ? list.map((h: any) => ({
        name: String(h.name ?? h.key ?? ""),
        value: String(h.value ?? ""),
      }))
    : [];
}
function pickBody(model: any): { bodyType: string | null; content: string } {
  const bodyType = model?.body?.mode ?? model?.body?.type ?? null;
  const content = model?.body?.json ?? model?.body?.text ?? model?.body?.raw ?? "";
  return {
    bodyType,
    content: typeof content === "string" ? content : JSON.stringify(content, null, 2),
  };
}
function pickParams(model: any): { name: string; value: string }[] {
  const list = model?.params ?? model?.query ?? [];
  return Array.isArray(list)
    ? list.map((p: any) => ({ name: String(p.name ?? ""), value: String(p.value ?? "") }))
    : [];
}
function pickAuth(model: any): { kind: string; fields: { name: string; value: string }[] } {
  const kind = model?.auth?.mode ?? model?.auth?.type ?? "none";
  const auth = model?.auth?.[kind] ?? {};
  const fields = Object.entries(auth).map(([name, value]) => ({ name, value: String(value) }));
  return { kind, fields };
}
function pickVars(model: any): { name: string; value: string }[] {
  const list = model?.vars?.req ?? model?.vars ?? [];
  if (Array.isArray(list))
    return list.map((v: any) => ({ name: String(v.name ?? ""), value: String(v.value ?? "") }));
  if (typeof list === "object" && list)
    return Object.entries(list).map(([name, value]) => ({ name, value: String(value) }));
  return [];
}

export function RequestScreen() {
  const node = useSelectedRequest();
  const [tab, setTab] = useState<RequestTab>("Body");

  useInput((_input, key) => {
    if (key.tab) {
      setTab((t) => {
        const i = REQUEST_TABS.indexOf(t);
        const dir = key.shift ? -1 : 1;
        const next = (i + dir + REQUEST_TABS.length) % REQUEST_TABS.length;
        return REQUEST_TABS[next]!;
      });
    }
  });

  if (!node) {
    return (
      <Box padding={1}>
        <Text>Select a request on the Collections screen (press 1).</Text>
      </Box>
    );
  }
  if (node.kind === "request-error") {
    return (
      <Box padding={1} flexDirection="column">
        <Text color="red">⚠ Parse error</Text>
        <Text dimColor>{node.path}</Text>
        <Box marginTop={1}>
          <Text>{node.message}</Text>
        </Box>
      </Box>
    );
  }
  if (node.kind !== "request") return null;

  const model = node.model as any;
  return (
    <Box padding={1} flexDirection="column">
      <MethodUrlBar method={pickMethod(model)} url={pickUrl(model)} />
      <Box marginTop={1}>
        <RequestTabBar active={tab} />
      </Box>
      <Box marginTop={1} flexDirection="column">
        {tab === "Headers" && <HeadersTab headers={pickHeaders(model)} />}
        {tab === "Body" && <BodyTab {...pickBody(model)} />}
        {tab === "Params" && <ParamsTab params={pickParams(model)} />}
        {tab === "Auth" && <AuthTab {...pickAuth(model)} />}
        {tab === "Vars" && <VarsTab vars={pickVars(model)} />}
      </Box>
      <Box marginTop={1}>
        <Text dimColor>tab/⇧tab switch sub-tab · s send · esc cancel</Text>
      </Box>
    </Box>
  );
}
