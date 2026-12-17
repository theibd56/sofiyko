import { describe, it, expect } from 'vitest';
import { verifyGl } from '../src/scenes/types';

type Fake = { debug: { onShaderError: null | ((...a: unknown[]) => void) }; info: { programs: { diagnostics?: { runnable: boolean } }[] }; compile(): void; render(): void; getContext(): { isContextLost(): boolean } };
const fake = (o: { shaderError?: boolean; notRunnable?: boolean; lost?: boolean } = {}): Fake => {
  const r: Fake = {
    debug: { onShaderError: null },
    info: { programs: [{ diagnostics: { runnable: !o.notRunnable } }] },
    compile() {},
    render() { if (o.shaderError) r.debug.onShaderError?.(); },
    getContext: () => ({ isContextLost: () => !!o.lost }),
  };
  return r;
};

describe('verifyGl', () => {
  it('passes for a healthy renderer', () => {
    expect(() => verifyGl(fake() as never, {} as never, {} as never)).not.toThrow();
  });
  it('throws when a shader fails to compile', () => {
    expect(() => verifyGl(fake({ shaderError: true }) as never, {} as never, {} as never)).toThrow();
  });
  it('throws when a program is not runnable', () => {
    expect(() => verifyGl(fake({ notRunnable: true }) as never, {} as never, {} as never)).toThrow();
  });
  it('throws when the context is lost', () => {
    expect(() => verifyGl(fake({ lost: true }) as never, {} as never, {} as never)).toThrow();
  });
});
