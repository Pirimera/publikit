import { Component, type ErrorInfo, type ReactNode } from 'react';

interface StoryBoundaryProps {
  story: string;
  children: ReactNode;
}

interface StoryBoundaryState {
  error: Error | null;
}

/** Keeps one failing story from taking the rest of the page down, and shows what it threw. */
export class StoryBoundary extends Component<StoryBoundaryProps, StoryBoundaryState> {
  state: StoryBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): StoryBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`Story "${this.props.story}" threw while rendering`, error, info.componentStack);
  }

  render(): ReactNode {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }
    return (
      <div role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm">
        <p className="font-medium text-destructive">This story threw while rendering.</p>
        <pre className="mt-2 whitespace-pre-wrap font-mono text-xs text-muted-foreground">{error.message}</pre>
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          className="mt-3 rounded-md border bg-background px-2.5 py-1 text-xs font-medium outline-none transition-colors hover:bg-surface-hover/40 focus-visible:ring-2 focus-visible:ring-ring"
        >
          Render it again
        </button>
      </div>
    );
  }
}
