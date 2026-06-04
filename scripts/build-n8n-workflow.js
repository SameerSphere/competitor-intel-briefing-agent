// Generates an importable n8n workflow JSON for the briefing agent.
// Run: node scripts/build-n8n-workflow.js
// Output: n8n/competitor-intel.workflow.json  (n8n -> Import from File)
//
// Design: a Schedule Trigger runs the Node pipeline (one Execute Command), then
// n8n reads the rendered HTML briefing and emails it via the native Gmail node,
// and logs the run to Google Sheets. Keeps the heavy lifting in tested code while
// delivery + logging stay no-code in n8n.

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(join(__dirname, '..'));

const wf = {
  name: 'Competitor Intelligence Briefing Agent',
  nodes: [
    {
      parameters: { rule: { interval: [{ field: 'weeks', weeksInterval: 1, triggerAtHour: 8 }] } },
      id: 'node-schedule',
      name: 'Weekly Trigger (Mon 8am)',
      type: 'n8n-nodes-base.scheduleTrigger',
      typeVersion: 1.2,
      position: [-120, 300],
    },
    {
      parameters: {
        command: `cd ${JSON.stringify(root)} && node scripts/run.js`,
      },
      id: 'node-run',
      name: 'Run intel pipeline',
      type: 'n8n-nodes-base.executeCommand',
      typeVersion: 1,
      position: [120, 300],
    },
    {
      parameters: {
        operation: 'read',
        fileSelector: join(root, 'output', 'briefing-email.html'),
        options: {},
      },
      id: 'node-readhtml',
      name: 'Read briefing HTML',
      type: 'n8n-nodes-base.readWriteFile',
      typeVersion: 1,
      position: [360, 300],
    },
    {
      parameters: { operation: 'text', binaryPropertyName: 'data', destinationKey: 'html', options: {} },
      id: 'node-tohtml',
      name: 'HTML to field',
      type: 'n8n-nodes-base.extractFromFile',
      typeVersion: 1,
      position: [600, 300],
    },
    {
      parameters: {
        sendTo: 'you@example.com',
        subject: '={{ "Weekly Competitor Intelligence Report — " + $now.format("yyyy-LL-dd") }}',
        emailType: 'html',
        message: '={{ $json.html }}',
        options: {},
      },
      id: 'node-gmail',
      name: 'Email briefing (Gmail)',
      type: 'n8n-nodes-base.gmail',
      typeVersion: 2.1,
      position: [840, 220],
    },
    {
      parameters: {
        operation: 'append',
        documentId: { __rl: true, value: 'REPLACE_WITH_YOUR_SHEET_ID', mode: 'id' },
        sheetName: { __rl: true, value: 'Log', mode: 'name' },
        columns: {
          mappingMode: 'defineBelow',
          value: {
            date: '={{ $now.format("yyyy-LL-dd") }}',
            status: 'briefing sent',
          },
        },
        options: {},
      },
      id: 'node-log',
      name: 'Log run (Google Sheets)',
      type: 'n8n-nodes-base.googleSheets',
      typeVersion: 4.5,
      position: [840, 400],
    },
  ],
  connections: {
    'Weekly Trigger (Mon 8am)': { main: [[{ node: 'Run intel pipeline', type: 'main', index: 0 }]] },
    'Run intel pipeline': { main: [[{ node: 'Read briefing HTML', type: 'main', index: 0 }]] },
    'Read briefing HTML': { main: [[{ node: 'HTML to field', type: 'main', index: 0 }]] },
    'HTML to field': {
      main: [[
        { node: 'Email briefing (Gmail)', type: 'main', index: 0 },
        { node: 'Log run (Google Sheets)', type: 'main', index: 0 },
      ]],
    },
  },
  settings: { executionOrder: 'v1' },
  pinData: {},
  meta: {},
};

const outDir = join(root, 'n8n');
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'competitor-intel.workflow.json');
writeFileSync(outPath, JSON.stringify(wf, null, 2));
console.log(`Wrote ${outPath}`);
console.log(`Nodes: ${wf.nodes.length}`);
