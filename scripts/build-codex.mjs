import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { build } from 'esbuild'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = path.join(root, 'codex', 'dist')

function escapeInlineScript(source) {
  return source.replace(/<\/script/gi, '<\\/script')
}

async function buildServer() {
  const outputFile = path.join(outputDir, 'server.mjs')
  await build({
    entryPoints: [path.join(root, 'codex', 'server.js')],
    outfile: outputFile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    sourcemap: false,
    legalComments: 'none',
  })
  const stat = await readFile(outputFile, 'utf8')
  console.log(`codex server: ${(Buffer.byteLength(stat) / 1024).toFixed(1)} KiB`)
}

async function buildUi() {
  const result = await build({
    entryPoints: [path.join(root, 'codex', 'ui-entry.js')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2022'],
    write: false,
    minify: true,
    legalComments: 'none',
  })
  const javascript = escapeInlineScript(result.outputFiles[0].text)
  const icon = await readFile(path.join(root, 'icon.svg'))
  const iconUrl = `data:image/svg+xml;base64,${icon.toString('base64')}`
  const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>日常任务</title>
    <link rel="icon" href="${iconUrl}" />
    <style>
      :root {
        color-scheme: light dark;
        --dsw-alias-bg-base: var(--color-background-primary, #ffffff);
        --dsw-alias-bg-layer-1: var(--color-background-secondary, #f7f7f8);
        --dsw-alias-bg-layer-2: var(--color-background-tertiary, #eeeff1);
        --dsw-alias-bg-overlay: var(--color-background-elevated, #ffffff);
        --dsw-alias-border-l1: var(--color-border-primary, rgba(15, 23, 42, 0.12));
        --dsw-alias-border-l2: var(--color-border-secondary, rgba(15, 23, 42, 0.22));
        --dsw-alias-brand-primary: var(--color-text-info, #2563eb);
        --dsw-alias-label-primary: var(--color-text-primary, #111827);
        --dsw-alias-label-secondary: var(--color-text-secondary, #667085);
        --dsw-alias-state-error-primary: var(--color-text-danger, #dc2626);
        --dsw-alias-state-success-primary: var(--color-text-success, #15803d);
        --dsw-alias-state-warn-primary: var(--color-text-warning, #b45309);
      }
      @media (prefers-color-scheme: dark) {
        :root:not([data-theme="light"]) {
          --dsw-alias-bg-base: var(--color-background-primary, #171717);
          --dsw-alias-bg-layer-1: var(--color-background-secondary, #202020);
          --dsw-alias-bg-layer-2: var(--color-background-tertiary, #2a2a2a);
          --dsw-alias-bg-overlay: var(--color-background-elevated, #262626);
          --dsw-alias-border-l1: var(--color-border-primary, rgba(255, 255, 255, 0.12));
          --dsw-alias-border-l2: var(--color-border-secondary, rgba(255, 255, 255, 0.22));
          --dsw-alias-brand-primary: var(--color-text-info, #60a5fa);
          --dsw-alias-label-primary: var(--color-text-primary, #f3f4f6);
          --dsw-alias-label-secondary: var(--color-text-secondary, #a1a1aa);
          --dsw-alias-state-error-primary: var(--color-text-danger, #f87171);
          --dsw-alias-state-success-primary: var(--color-text-success, #4ade80);
          --dsw-alias-state-warn-primary: var(--color-text-warning, #fbbf24);
        }
      }
      :root[data-theme="dark"] {
        --dsw-alias-bg-base: var(--color-background-primary, #171717);
        --dsw-alias-bg-layer-1: var(--color-background-secondary, #202020);
        --dsw-alias-bg-layer-2: var(--color-background-tertiary, #2a2a2a);
        --dsw-alias-bg-overlay: var(--color-background-elevated, #262626);
        --dsw-alias-border-l1: var(--color-border-primary, rgba(255, 255, 255, 0.12));
        --dsw-alias-border-l2: var(--color-border-secondary, rgba(255, 255, 255, 0.22));
        --dsw-alias-brand-primary: var(--color-text-info, #60a5fa);
        --dsw-alias-label-primary: var(--color-text-primary, #f3f4f6);
        --dsw-alias-label-secondary: var(--color-text-secondary, #a1a1aa);
        --dsw-alias-state-error-primary: var(--color-text-danger, #f87171);
        --dsw-alias-state-success-primary: var(--color-text-success, #4ade80);
        --dsw-alias-state-warn-primary: var(--color-text-warning, #fbbf24);
      }
      html, body, #root { height: 100%; margin: 0; min-height: 0; }
      body {
        overflow: hidden;
        background: var(--dsw-alias-bg-base);
        font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      #dt-agent-entry {
        position: fixed;
        right: 18px;
        bottom: 18px;
        z-index: 60;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        height: 36px;
        padding: 0 13px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 999px;
        background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1));
        color: var(--dsw-alias-label-primary);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
        font: inherit;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
      }
      #dt-agent-entry:hover:not(:disabled) {
        border-color: var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-brand-primary);
      }
      #dt-agent-entry:disabled { opacity: 0.6; cursor: default; }
      #dt-agent-entry svg {
        width: 16px;
        height: 16px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.4;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      #dt-agent-toast {
        position: fixed;
        right: 18px;
        bottom: 62px;
        z-index: 60;
        max-width: 310px;
        padding: 8px 11px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1));
        color: var(--dsw-alias-label-primary);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
        font: 12px/1.5 system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      }
      #dt-agent-toast[data-error="1"] { color: var(--dsw-alias-state-error-primary); }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>${javascript}</script>
  </body>
</html>
`
  const outputFile = path.join(outputDir, 'ui.html')
  await writeFile(outputFile, html, 'utf8')
  console.log(`codex ui: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KiB`)
}

await mkdir(outputDir, { recursive: true })
await buildServer()
await buildUi()
