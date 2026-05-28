import { Component, type ErrorInfo, type ReactNode } from "react";
import { Box, Text } from "ink";
import { logError } from "../util/log.js";

interface State {
  err: Error | null;
}
interface Props {
  children: ReactNode;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { err: null };
  static getDerivedStateFromError(err: Error): State {
    return { err };
  }
  componentDidCatch(err: Error, info: ErrorInfo): void {
    void logError(err.message, err.stack ?? info.componentStack);
  }
  render() {
    if (this.state.err) {
      return (
        <Box flexDirection="column" padding={1}>
          <Text color="red" bold>
            Something broke.
          </Text>
          <Box marginTop={1}>
            <Text>{this.state.err.message}</Text>
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Logged to ~/.config/bruno-tui/log.txt</Text>
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Press q to quit.</Text>
          </Box>
        </Box>
      );
    }
    return this.props.children;
  }
}
