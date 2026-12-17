import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import SceneHost from '../src/scenes/SceneHost';

const handle = () => ({ start: vi.fn(), stop: vi.fn(), dispose: vi.fn(), setQuality: vi.fn() });

describe('SceneHost', () => {
  it('renders the fallback when the scene cannot be created', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<SceneHost create={() => Promise.reject(new Error('no webgl'))} active fallback={<p>запасной</p>} />);
    expect(await screen.findByText('запасной')).toBeInTheDocument();
  });
  it('starts when active, stops when not, disposes on unmount', async () => {
    const h = handle();
    const { rerender, unmount } = render(<SceneHost create={() => Promise.resolve(h)} active fallback={null} />);
    await waitFor(() => expect(h.start).toHaveBeenCalled());
    rerender(<SceneHost create={() => Promise.resolve(h)} active={false} fallback={null} />);
    expect(h.stop).toHaveBeenCalled();
    unmount();
    expect(h.dispose).toHaveBeenCalledTimes(1);
  });
  it('disposes a scene that finishes creating after unmount', async () => {
    const h = handle();
    let resolve!: (v: typeof h) => void;
    const { unmount } = render(<SceneHost create={() => new Promise<typeof h>((r) => { resolve = r; })} active fallback={null} />);
    unmount();
    resolve(h);
    await waitFor(() => expect(h.dispose).toHaveBeenCalledTimes(1));
    expect(h.start).not.toHaveBeenCalled();
  });
  it('switches to the fallback when the WebGL context is lost later', async () => {
    const h = handle();
    const { container } = render(<SceneHost create={() => Promise.resolve(h)} active fallback={<p>запасной</p>} />);
    await waitFor(() => expect(h.start).toHaveBeenCalled());
    container.querySelector('canvas')!.dispatchEvent(new Event('webglcontextlost'));
    expect(await screen.findByText('запасной')).toBeInTheDocument();
    expect(h.dispose).toHaveBeenCalledTimes(1);
  });
});
