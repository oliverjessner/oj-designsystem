import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

export async function verifyConsumer(tarball) {
  const source = process.cwd();
  if (!tarball) {
    const [pack] = JSON.parse(
      execFileSync(
        'npm',
        ['pack', '--ignore-scripts', '--dry-run=false', '--json'],
        {
          encoding: 'utf8',
        },
      ),
    );
    tarball = path.resolve(source, pack.filename);
  }
  const artifact = path.resolve(source, tarball);
  const directory = await mkdtemp(
    path.join(os.tmpdir(), 'oj-packed-consumer-'),
  );
  try {
    for (const example of ['vanilla', 'website', 'tauri-about']) {
      const target = path.join(directory, example);
      await cp(path.join(source, 'examples', example), target, {
        recursive: true,
        filter: (file) => !/(?:^|\/)(?:node_modules|dist)(?:\/|$)/.test(file),
      });
      const pkg = JSON.parse(
        await readFile(path.join(target, 'package.json'), 'utf8'),
      );
      pkg.dependencies['oli-designsystem'] = pathToFileURL(artifact).href;
      await writeFile(
        path.join(target, 'package.json'),
        JSON.stringify(pkg, null, 2) + '\n',
      );
      execFileSync(
        'npm',
        [
          'install',
          '--ignore-scripts',
          '--no-audit',
          '--no-fund',
          '--dry-run=false',
        ],
        { cwd: target, stdio: 'pipe' },
      );
      execFileSync('npm', ['run', 'build'], { cwd: target, stdio: 'pipe' });
      if (example === 'vanilla') {
        // Resolve declarations from the installed tarball, outside this repo.
        const fixture = 'api-consumer.mts';
        await cp(
          path.join(source, 'tests', fixture),
          path.join(target, fixture),
        );
        execFileSync(
          process.execPath,
          [
            fileURLToPath(import.meta.resolve('typescript/bin/tsc')),
            '--strict',
            '--noEmit',
            '--module',
            'NodeNext',
            fixture,
          ],
          { cwd: target, stdio: 'inherit' },
        );
        console.log(
          'Packed AboutPanel, AboutModal, AppSettings and Sidebar type checks passed.',
        );
      }
      execFileSync(
        'node',
        [
          '--input-type=module',
          '-e',
          `
        import assert from 'node:assert/strict';
        import { readFile } from 'node:fs/promises';
        const api = await import('oli-designsystem');
        for (const name of ['initOJ','initSidebars','setSidebarCollapsed','initAppHeaders','initTheme','applyTheme','initTabs','initDropdowns','createMultiselect','createAboutPanel','createAboutModal','createAppSettings','initTooltips','initDialogs','initCountUps','initVideoPreviews','openDialog','closeDialog','confirmDialog','toast']) assert.equal(typeof api[name], 'function');
        for (const name of ['styles.css','tokens.css','fonts.css','fontawesome.css','theme-init.js']) await readFile(new URL(import.meta.resolve('oli-designsystem/'+name)));
        assert.equal(api.initOJ instanceof Function, true);
        if (${JSON.stringify(example)} === 'tauri-about') {
          for (const file of ['index.html', 'about.html', 'about-appearance.js']) {
            assert((await readFile('dist/'+file)).length > 0);
          }
          const main = JSON.parse(await readFile('capabilities/main-about.json', 'utf8'));
          const about = JSON.parse(await readFile('capabilities/about-panel.json', 'utf8'));
          const calls = [];
          globalThis.window = { __TAURI_INTERNALS__: { invoke: async (command) => {
            calls.push(command);
            return command === 'plugin:window|get_all_windows' ? ['oj-about'] : null;
          } } };
          const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
          const { getName, getVersion } = await import('@tauri-apps/api/app');
          const { openUrl } = await import('@tauri-apps/plugin-opener');
          const window = await WebviewWindow.getByLabel('oj-about');
          await window.unminimize();
          await window.show();
          await window.setFocus();
          await window.close();
          await getName();
          await getVersion();
          await openUrl('https://oliverjessner.at/');
          const expected = [
            ['plugin:window|get_all_windows', main, 'core:window:allow-get-all-windows'],
            ['plugin:window|unminimize', main, 'core:window:allow-unminimize'],
            ['plugin:window|show', main, 'core:window:allow-show'],
            ['plugin:window|set_focus', main, 'core:window:allow-set-focus'],
            ['plugin:window|close', main, 'core:window:allow-close'],
            ['plugin:app|name', about, 'core:app:allow-name'],
            ['plugin:app|version', about, 'core:app:allow-version'],
            ['plugin:opener|open_url', about, 'opener:allow-open-url'],
          ];
          assert.deepEqual(calls, expected.map(([command]) => command));
          for (const [, capability, permission] of expected) {
            assert(capability.permissions.some((entry) => (entry.identifier ?? entry) === permission), permission);
          }
          console.log('Pinned Tauri SDK IPC commands match example capabilities (mock IPC, no native host).');
        }
      `,
        ],
        { cwd: target, stdio: 'pipe' },
      );
      console.log(
        `Packed-package ${example} consumer: install, Vite production build and ESM/CSS exports passed.`,
      );
    }
  } catch (error) {
    console.error(
      `Consumer verification workspace retained for debugging: ${directory}`,
    );
    throw error;
  }
  await rm(directory, { recursive: true, force: true });
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await verifyConsumer();
}
