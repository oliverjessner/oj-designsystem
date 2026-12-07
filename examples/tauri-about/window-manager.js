import { aboutUrl } from './appearance.js';

export const ABOUT_LABEL = 'oj-about';
export const ABOUT_READY = 'oj:about-ready';
export const ABOUT_REQUEST_READY = 'oj:about-request-ready';
export const ABOUT_APPEARANCE = 'oj:about-appearance';

const asError = (value) =>
  value instanceof Error ? value : new Error(String(value));

// Register before awaiting creation. Late registration results are also released
// if an event/error/timeout has already settled the operation.
function waitForEvents(register, timeout, message) {
  let settled = false;
  let resolve;
  let reject;
  const unlisten = [];
  const promise = new Promise((accept, decline) => {
    resolve = accept;
    reject = decline;
  });
  // Readiness and native creation run together; both may reject before the
  // caller reaches their Promise.all below.
  promise.catch(() => {});
  const finish = (error, value) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    for (const stop of unlisten) stop();
    if (error) reject(asError(error));
    else resolve(value);
  };
  const timer = setTimeout(() => finish(new Error(message)), timeout);
  const registered = Promise.all(
    register.map((start) => {
      let registration;
      try {
        registration = start((value) => finish(null, value), finish);
      } catch (error) {
        finish(error);
        return Promise.reject(error);
      }
      return Promise.resolve(registration).then((stop) => {
        if (settled) stop();
        else unlisten.push(stop);
      });
    }),
  ).catch((error) => {
    finish(error);
    throw error;
  });
  registered.catch(() => {});
  return {
    promise,
    registered,
    cancel: () => finish(new Error('About window operation cancelled.')),
  };
}

/** App integration only: one bounded operation owns creation/reuse at a time. */
export function createAboutWindowManager({
  WebviewWindow,
  listen,
  emitTo,
  getAppearance,
  label = ABOUT_LABEL,
  parentLabel = 'main',
  page = 'about.html',
  timeout = 10000,
}) {
  let pending;
  let disposed = false;
  const waits = new Set();
  const assertActive = () => {
    if (disposed) throw new Error('About window manager has been disposed.');
  };

  async function open() {
    assertActive();
    const ready = waitForEvents(
      [
        (accept, decline) =>
          listen(
            ABOUT_READY,
            ({ payload }) => {
              if (payload?.label !== label) return;
              if (payload.error) decline(payload.error);
              else accept();
            },
            { target: { kind: 'WebviewWindow', label: parentLabel } },
          ),
      ],
      timeout,
      'The About page did not become ready. Check its capability and frontend entry.',
    );
    waits.add(ready);
    let created;
    let window;
    let createdByThisCall = false;
    try {
      await ready.registered;
      assertActive();
      window = await WebviewWindow.getByLabel(label);
      assertActive();
      if (!window) {
        window = new WebviewWindow(label, {
          url: aboutUrl(page, getAppearance(), parentLabel),
          title: 'About',
          width: 420,
          height: 460,
          center: true,
          resizable: false,
          maximizable: false,
          visible: false,
        });
        createdByThisCall = true;
        created = waitForEvents(
          [
            (accept) => window.once('tauri://created', accept),
            (_accept, decline) =>
              window.once('tauri://error', ({ payload }) => decline(payload)),
          ],
          timeout,
          'Tauri did not finish creating the About window.',
        );
        waits.add(created);
      }
      await Promise.all([
        (created?.promise ?? Promise.resolve()).then(() => {
          assertActive();
          return emitTo(label, ABOUT_REQUEST_READY, { parentLabel });
        }),
        ready.promise,
      ]);
      assertActive();
      // Resolve again after async creation so a concurrent theme change is
      // reflected before showing either a new or an existing window.
      await emitTo(label, ABOUT_APPEARANCE, getAppearance());
      assertActive();
      await window.unminimize();
      assertActive();
      await window.show();
      assertActive();
      await window.setFocus();
      return window;
    } catch (error) {
      // A failed new hidden page must not become a permanently broken singleton.
      // Preserve windows which existed before this call, including focus errors.
      if (createdByThisCall) {
        try {
          await window.close();
        } catch {
          // Creation may have failed before a native window existed.
        }
      }
      throw error;
    } finally {
      ready.cancel();
      waits.delete(ready);
      created?.cancel();
      waits.delete(created);
    }
  }

  return {
    open() {
      if (disposed)
        return Promise.reject(
          new Error('About window manager has been disposed.'),
        );
      if (pending) return pending;
      pending = open();
      const current = pending;
      const release = () => {
        if (pending === current) pending = undefined;
      };
      current.then(release, release);
      return current;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const wait of waits) wait.cancel();
      waits.clear();
    },
  };
}
