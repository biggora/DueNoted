import { describe, it, expect, beforeEach } from 'vitest';
import { useUiStore } from './use-ui-store';

describe('useUiStore', () => {
  beforeEach(() => {
    // Reset store state
    useUiStore.setState({
      sidebarOpen: true,
    });
  });

  it('should have initial state', () => {
    const state = useUiStore.getState();
    expect(state.sidebarOpen).toBe(true);
  });

  it('should set sidebar open status', () => {
    useUiStore.getState().setSidebarOpen(false);
    expect(useUiStore.getState().sidebarOpen).toBe(false);

    useUiStore.getState().setSidebarOpen(true);
    expect(useUiStore.getState().sidebarOpen).toBe(true);
  });

  it('should toggle sidebar', () => {
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(false);

    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(true);
  });
});
