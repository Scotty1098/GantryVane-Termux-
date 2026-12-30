const RUNNER_HTML = `<!doctype html>
<html>
  <body>
    <script>
      const send = (payload) => parent.postMessage(payload, '*');
      window.addEventListener('message', (event) => {
        const data = event.data || {};
        if (data.type === 'run') {
          const logs = [];
          const fakeConsole = {
            log: (...args) => logs.push(args.map(String).join(' ')),
            warn: (...args) => logs.push('warn: ' + args.map(String).join(' ')),
            error: (...args) => logs.push('error: ' + args.map(String).join(' ')),
          };
          try {
            const runner = new Function('console', '"use strict";\\n' + data.code);
            runner(fakeConsole);
            send({ type: 'result', id: data.id, logs });
          } catch (error) {
            send({ type: 'result', id: data.id, logs, error: String(error) });
          }
        }
        if (data.type === 'load-control') {
          try {
            const factory = new Function('"use strict";\\n' + data.code + '\\n; return typeof control === "function" ? control : null;');
            const fn = factory();
            if (!fn) throw new Error('Define a function named control(state).');
            window.__control = fn;
            send({ type: 'control-ready', id: data.id });
          } catch (error) {
            send({ type: 'control-ready', id: data.id, error: String(error) });
          }
        }
        if (data.type === 'tick') {
          try {
            const result = window.__control ? window.__control(data.state) : { throttle: 0, steer: 0 };
            const throttle = Number(result && result.throttle);
            const steer = Number(result && result.steer);
            send({
              type: 'tick-result',
              id: data.id,
              throttle: Number.isFinite(throttle) ? Math.max(-1, Math.min(1, throttle)) : 0,
              steer: Number.isFinite(steer) ? Math.max(-1, Math.min(1, steer)) : 0,
            });
          } catch (error) {
            send({ type: 'tick-result', id: data.id, error: String(error), throttle: 0, steer: 0 });
          }
        }
      });
      send({ type: 'ready' });
    </script>
  </body>
</html>`

export type SandboxHandle = {
  iframe: HTMLIFrameElement
  run: (code: string) => Promise<{ logs: string[]; error?: string }>
  loadControl: (code: string) => Promise<{ error?: string }>
  tick: (state: Record<string, number | boolean>) => Promise<{ throttle: number; steer: number; error?: string }>
  destroy: () => void
}

function nextId(): string {
  return Math.random().toString(36).slice(2)
}

export function createSandbox(host: HTMLElement): SandboxHandle {
  const iframe = document.createElement('iframe')
  iframe.setAttribute('sandbox', 'allow-scripts')
  iframe.setAttribute('title', 'Restricted code runner')
  iframe.style.display = 'none'
  iframe.srcdoc = RUNNER_HTML
  host.appendChild(iframe)

  let ready: Promise<void> = new Promise((resolve) => {
    const onReady = (event: MessageEvent) => {
      if (event.source === iframe.contentWindow && event.data?.type === 'ready') {
        window.removeEventListener('message', onReady)
        resolve()
      }
    }
    window.addEventListener('message', onReady)
  })

  const request = <T,>(payload: Record<string, unknown>, match: string, timeoutMs = 1500): Promise<T> =>
    ready.then(
      () =>
        new Promise<T>((resolve, reject) => {
          const id = nextId()
          const timer = window.setTimeout(() => {
            window.removeEventListener('message', onMessage)
            reject(new Error('Sandbox timed out. The script may be stuck in a loop.'))
          }, timeoutMs)
          const onMessage = (event: MessageEvent) => {
            if (event.source !== iframe.contentWindow) return
            if (event.data?.type !== match || event.data?.id !== id) return
            window.clearTimeout(timer)
            window.removeEventListener('message', onMessage)
            resolve(event.data as T)
          }
          window.addEventListener('message', onMessage)
          iframe.contentWindow?.postMessage({ ...payload, id }, '*')
        }),
    )

  return {
    iframe,
    run: async (code) => {
      const result = await request<{ logs: string[]; error?: string }>({ type: 'run', code }, 'result', 2000)
      return { logs: result.logs ?? [], error: result.error }
    },
    loadControl: async (code) => {
      const result = await request<{ error?: string }>({ type: 'load-control', code }, 'control-ready', 2000)
      return { error: result.error }
    },
    tick: async (state) => {
      const result = await request<{ throttle: number; steer: number; error?: string }>(
        { type: 'tick', state },
        'tick-result',
        800,
      )
      return result
    },
    destroy: () => {
      iframe.remove()
      ready = Promise.resolve()
    },
  }
}
