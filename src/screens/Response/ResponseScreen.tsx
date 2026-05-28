/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Box, Text, useInput } from "ink";
import { useStore } from "../../state/store.js";
import { useResponseFor, useRunStatusFor } from "../../state/selectors.js";
import { ResponseStatusLine } from "./ResponseStatusLine.js";
import { ResponseTabBar, RESPONSE_TABS, type ResponseTab } from "./ResponseTabBar.js";
import { BodyTab } from "./tabs/BodyTab.js";
import { HeadersTab } from "./tabs/HeadersTab.js";
import { TestsTab } from "./tabs/TestsTab.js";
import { TimingTab } from "./tabs/TimingTab.js";
import { CookiesTab } from "./tabs/CookiesTab.js";

function pick(result: any) {
  const status = result?.status ?? result?.response?.status;
  const ms = result?.timing ?? result?.responseTime ?? result?.response?.responseTime ?? result?.ms;
  const headers = result?.headers ?? result?.response?.headers;
  const body = result?.body ?? result?.response?.data ?? result?.response?.body ?? result?.data;
  const contentType = headers?.["content-type"] ?? headers?.["Content-Type"];
  const tests = result?.tests ?? result?.testResults;
  const cookies = result?.cookies;
  const bytes =
    typeof body === "string" ? Buffer.byteLength(body) : (result?.response?.size ?? result?.size);
  return { status, ms, headers, body, contentType, tests, cookies, bytes };
}

export function ResponseScreen() {
  const selectedId = useStore((s) => s.selectedRequestId);
  const result = useResponseFor(selectedId);
  const status = useRunStatusFor(selectedId);
  const [tab, setTab] = useState<ResponseTab>("Body");

  useInput((_input, key) => {
    if (key.tab) {
      setTab((t) => {
        const i = RESPONSE_TABS.indexOf(t);
        const dir = key.shift ? -1 : 1;
        return RESPONSE_TABS[(i + dir + RESPONSE_TABS.length) % RESPONSE_TABS.length]!;
      });
    }
  });

  if (!selectedId) {
    return (
      <Box padding={1}>
        <Text>Select a request first (press 1).</Text>
      </Box>
    );
  }
  if (!result) {
    return (
      <Box padding={1} flexDirection="column">
        <Text dimColor>no response yet</Text>
        <Text dimColor>{status?.status === "running" ? "running…" : "press s to send"}</Text>
      </Box>
    );
  }

  const p = pick(result);
  return (
    <Box padding={1} flexDirection="column">
      <ResponseStatusLine status={p.status} ms={p.ms} bytes={p.bytes} />
      <Box marginTop={1}>
        <ResponseTabBar active={tab} />
      </Box>
      <Box marginTop={1} flexDirection="column">
        {tab === "Body" && <BodyTab body={p.body} contentType={p.contentType} />}
        {tab === "Headers" && <HeadersTab headers={p.headers} />}
        {tab === "Tests" && <TestsTab tests={p.tests} />}
        {tab === "Timing" && <TimingTab ms={p.ms} />}
        {tab === "Cookies" && <CookiesTab cookies={p.cookies} />}
      </Box>
    </Box>
  );
}
