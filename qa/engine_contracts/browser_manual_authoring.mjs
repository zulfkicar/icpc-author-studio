// Run only on a disposable server. All problem data enters through the Studio UI.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { withStudioBrowser } from "./studio_cdp.mjs";

const base = process.env.ENGINE_UI_BASE;
const outputDir = process.env.STUDIO_RECOVERY_OUTPUT;
assert.ok(outputDir && process.env.STUDIO_DISPOSABLE === "1", "Use a disposable local Studio instance");
const name = "Longest Climb " + Date.now().toString().slice(-6);
await withStudioBrowser(base, async ({ open, run, send, shot }) => {
  const capture = async file => writeFileSync(join(outputDir, file + ".png"), await shot());
  const step = async (label, source) => {
    console.log(label);
    try { return await run(source); }
    catch (error) {
      await capture("failure");
      console.error(await run("return document.body.innerText.slice(-1400)"));
      throw error;
    }
  };
  if (process.env.STUDIO_WITHOUT_CHAT === "1") {
    await send("Network.enable");
    await send("Network.setBlockedURLs", { urls: ["*/api/engine/*"] });
  }
  await open();
  const common = String.raw`
    const saved = async () => {
      click('#studio-save');
      await wait(() => $('#studio-file-state').textContent.startsWith('Saved at'), 'saved');
      await wait(() => !$('#studio-save').disabled || $('#studio-alert').textContent.includes('Saved ' + $('#studio-file-path').textContent), 'save receipt');
    };
    const edit = async value => {
      await wait(() => window.monaco?.editor.getEditors()[0]?.getModel(), 'Monaco');
      monaco.editor.getEditors()[0].setValue(value);
      await saved();
    };
    const add = async (role, text, lang='py') => {
      if (role === 'Reference solution') await press('+ Reference solution', '#studio-tree');
      else click('#studio-new-file');
      const choice = $('#file-role');
      choice.value = [...choice.options].find(item => item.text === role).value;
      choice.dispatchEvent(new Event('change'));
      $('#file-language').value = lang;
      $('#file-language').dispatchEvent(new Event('change'));
      const path = $('#studio-new-path').value;
      $('#studio-file-form').requestSubmit();
      await wait(() => $('#studio-file-path').textContent === path, path);
      await edit(text);
    };
    const action = mode => click('[data-operation="'+mode+'"]');
  `;
  await step("Create and edit statement", common + `
    await wait(() => !$('#workspace-start').hidden, 'new problem');
    check($('#manual-create').getClientRects().length > 0, 'visible manual form');
    type($('#manual-name'), ${JSON.stringify(name)});
    $('#manual-create').requestSubmit();
    await wait(() => !$('#statement-sections').hidden, 'standard statement');
    click('#studio-create');
    click('#manual-back');
    check($('#manual-title').textContent === ${JSON.stringify(name)}, 'cancel keeps workspace');
    click('#statement-sections');
    type($('#section-task'), 'Find the longest contiguous run of increasing heights.');
    type($('#section-input'), 'The first line contains the number of heights. The next line contains the heights in order.');
    type($('#section-output'), 'Print the length of the longest strictly increasing contiguous run.');
    type($('#section-bounds'), 'The number of heights is between 1 and 100.\\nEach height is an integer between 0 and 1000.');
    $('#section-form').requestSubmit();
    await saved();
    click('#statement-sections');
    type($('#section-task'), 'Find the length of the longest contiguous run of strictly increasing heights. Equal heights break a run.');
    type($('#section-notes'), 'A single mountain forms a run of length one.');
    $('#section-form').requestSubmit();
    const draftURL = location.href;
    click('.studio-sidebar-end [data-ai-settings]');
    await wait(() => $('#ai-settings').open && !$('#ai-fields').disabled, 'in-place AI settings');
    click('#ai-cancel');
    await command('provider settings');
    await wait(() => $('#ai-settings').open && !$('#ai-fields').disabled, 'reopen settings');
    click('#ai-cancel');
    check(location.href === draftURL && !$('#studio-save').disabled, 'unsaved draft retained');
    await saved();
    click('#manual-rename');
    type($('#manual-new-title'), ${JSON.stringify(name)} + ' Final');
    $('#manual-rename-form').requestSubmit();
    await wait(() => $('#manual-title').textContent.endsWith(' Final'), 'rename');
  `);
  await capture("statement");
  await step("Write sample, two solutions, validator and generator", common + String.raw`
    await press('01.in', '#studio-tree');
    await wait(() => $('#studio-file-path').textContent === 'data/sample/01.in', 'sample file');
    await edit('6\n1 2 2 3 4 1\n');
    await add('Reference solution', '#include <iostream>\n#include <algorithm>\nint main(){int n,h,last=-1,cur=0,best=0;std::cin>>n;while(n--){std::cin>>h;cur=h>last?cur+1:1;best=std::max(best,cur);last=h;}std::cout<<best<<"\\n";}\n','cpp');
    await add('Wrong solution', 'n=int(input())\na=list(map(int,input().split()))\nbest=cur=1\nfor x,y in zip(a,a[1:]):\n    cur=cur+1 if x<=y else 1\n    best=max(best,cur)\nprint(best)\n');
    await add('Input validator', 'import sys\nlines=sys.stdin.read().splitlines()\nif len(lines)!=2: sys.exit(1)\nn=int(lines[0])\na=list(map(int,lines[1].split()))\nsys.exit(42 if 1<=n<=100 and len(a)==n and all(0<=x<=1000 for x in a) else 1)\n');
    await add('Test generator', 'import random\nseed=int(input())\nr=random.Random(seed)\na=[r.randrange(10) for _ in range(8)]\nprint(9 if seed==0 else 8)\nprint(*a)\n');
    action('tests');
    await wait(() => $('.studio-generator'), 'generator controls');
    type($('.studio-generator input'), '0');
    $('.studio-generator').requestSubmit();
    await wait(() => output().includes('Rejected'), 'invalid seed');
    check(!button('Save 1 new test') && output().includes('No new tests to save'), 'rejected preview cannot save');
    await press('Back to tests');
    await wait(() => $('.studio-generator'), 'generator');
    type($$('.studio-generator input')[1],'3');
    $('.studio-generator').requestSubmit();
    await wait(() => button('Save 3 new tests'), 'three valid previews');
  `);
  await capture("generated");
  await step("Inspect and run saved tests", common + String.raw`
    await press('Save 3 new tests');
    await wait(() => output().includes('4 saved inputs'), 'case list');
    $('.studio-generator').requestSubmit();
    await wait(() => output().includes('Already exists'), 'protect earlier generated input');
    check(!button('Save 1 new test') && output().includes('No new tests to save'), 'cannot replace existing cases');
    await press('Back to tests');
    await press('Build expected answers');
    await wait(() => output().includes('1 sample · 3 secret · 1 reference'), 'plan');
    await press('Build expected answers');
    await wait(() => output().includes('4 answer file(s) written'), 'built answers');
    action('tests');
    await press('Run case');
    await wait(() => button('Run saved source'), 'run case');
    await press('Run saved source');
    await wait(() => output().includes('Matches expected output'), 'saved reference');
    action('verify');
    await press('Measure limits');
    await press('Measure saved package');
    await wait(() => output().includes('Limits measured'), 'timed references');
    await press('Open verification');
    await press('Verify saved package');
    await wait(() => output().includes('Package verified'), 'package verification');
    await wait(() => button('Replay failing case'), 'counterexample link');
    button('Replay failing case').closest('details').open = true;
  `);
  await capture("verified");
  const download = await step("Replay the incorrect solution, review and export", common + String.raw`
    await press('Replay failing case');
    await press('Run saved source');
    await wait(() => output().includes('Output mismatch'), 'reproduced mismatch');
    check(output().includes('wrong.py'), 'selected wrong solution');
    action('export');
    await press('Review package changes');
    check(!button('Generate ZIP'), 'approval gate');
    await press('Approve saved snapshot');
    await press('Generate ZIP');
    const link = await wait(() => $('.studio-download'), 'download');
    return link.href;
  `);
  const response = await fetch(download);
  assert.ok(response.ok);
  assert.match(response.headers.get('content-disposition'), /-final-domjudge\.zip/);
  writeFileSync(join(outputDir, "verified.zip"), new Uint8Array(await response.arrayBuffer()));
  await capture("export");
  await send("Page.reload");
  await new Promise(resolve => setTimeout(resolve, 1100));
  await send("Emulation.setDeviceMetricsOverride", {width:390,height:844,deviceScaleFactor:1,mobile:true});
  await step("Reopen and inspect on a narrow screen", common + `
    await wait(() => $('#manual-title').textContent === ${JSON.stringify(name)} + ' Final', 'reopen');
    action('tests');
    await wait(() => output().includes('4 saved inputs'), 'reopen tests');
    check(document.documentElement.scrollWidth <= 390, 'no horizontal overflow');
  `);
  await capture("phone");
  await send("Emulation.clearDeviceMetricsOverride");
  await step("Edit a saved case and block the old release", common + String.raw`
    click('#studio-close-output');
    await press('01.in', '#studio-tree');
    await wait(() => $('#studio-file-path').textContent === 'data/sample/01.in', 'saved sample');
    await edit('6\n1 2 2 3 4 4\n');
    action('export');
    await wait(() => button('Open verification'), 'changed package');
    check(!$('.studio-download'), 'stale download hidden');
  `);
  assert.equal((await fetch(download)).status, 409);
  console.log(JSON.stringify({name, download, bytes:response.headers.get("content-length")}));
});
