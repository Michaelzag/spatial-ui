import { describe, expect, it, vi } from 'vitest';
import { createHoverStore } from './createHoverStore';

describe('createHoverStore', () => {
  it('notifies subscribers only when values actually change', () => {
    const store = createHoverStore<{ item: string | null; cluster: string | null }>({
      item: null,
      cluster: null,
    });
    const listener = vi.fn();
    const unsub = store.subscribe(listener);

    store.patch({ item: null });
    expect(listener).not.toHaveBeenCalled();

    store.patch({ item: 'SKU-1' });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toEqual({ item: 'SKU-1', cluster: null });

    store.patch({ item: 'SKU-1' });
    expect(listener).toHaveBeenCalledTimes(1);

    store.clear();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.getSnapshot()).toEqual({ item: null, cluster: null });

    unsub();
    store.patch({ cluster: 'WH' });
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
