// Run against a fresh, disposable "python -m examples.beacon_ring" process only.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pause, withStudioBrowser } from "./studio_cdp.mjs";

const { ENGINE_UI_BASE: base, STUDIO_RECOVERY_OUTPUT: out, STUDIO_DISPOSABLE } = process.env;
assert.ok(STUDIO_DISPOSABLE === "1" && out, "Set STUDIO_DISPOSABLE and STUDIO_RECOVERY_OUTPUT");
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const api = base + "/api/workspaces/beacon-ring";
const original = await (await fetch(api + "/studio")).json();
assert.equal(original.meta?.name, "Beacon Ring");
assert.equal(original.meta?.author, "Author Studio example");
assert.equal(original.lastReport, null, "Only use a new copy");
assert.equal(original.tree.filter(f => f.path.endsWith(".in")).length, 1);
mkdirSync(out, { recursive: true });
await withStudioBrowser(base, async ({ open, run, send, shot, browser }) => {
  await send("Network.enable");
  await send("Network.setBlockedURLs", {urls: ["*/api/engine/*"]});
  const size = async (width,height) => {
    await send("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:width<600});
    await pause(350);
  };
  const capture = async name => {
    await pause(400);
    writeFileSync(join(out, name + ".png"), await shot());
  };
  await size(1280, 1024);
  await open("/#workspace=beacon-ring");
  try {
    await run(`
      await wait(()=>!$('#statement-sections').hidden,'editable statement');
      await press('line.py','#studio-tree');
      await wait(()=>$('#studio-file-path').textContent.endsWith('line.py'),'wrong source');
      click('[data-operation="tests"]');
      await wait(()=>$('.studio-generator'),'generator');
      type($$('.studio-generator input')[1],'5');
      $('.studio-generator').requestSubmit();
      await press('Save 5 new tests');
      await wait(()=>output().includes('6 saved inputs'),'cases saved');
      await press('Build expected answers');
      await press('Build expected answers');
      await wait(()=>output().includes('6 answer file(s) written'),'answers built');
      await press('Open verification');
      await press('Measure limits');
      await press('Measure saved package');
      await wait(()=>output().includes('Limits measured'),'limits');
      await press('Open verification');
      await press('Verify saved package');
      await wait(()=>output().includes('Package verified'),'verification');
      const failure = await wait(()=>button('Replay failing case')?.closest('details'),'failure');
      check(failure.textContent.includes('seed-2.in'),'first failing seed');
      failure.open=true;
      $('#studio-output-split').focus();
    `);
    await send("Input.dispatchKeyEvent",{type:"keyDown",key:"End",code:"End",windowsVirtualKeyCode:35});
    await send("Input.dispatchKeyEvent",{type:"keyUp",key:"End",code:"End",windowsVirtualKeyCode:35});
    await run("$('#studio-output-title').focus(); $('#studio-output').scrollTop=0");
    await capture("verified");
    const state = await (await fetch(api + "/studio")).json();
    const report = state.lastReport;
    assert.equal(state.workflow.canExport, false);
    assert.equal(report.status, "verified");
    assert.equal(report.counts.tests, 6);
    assert.ok(report.tests.every(t => t.validatorPassed && t.solutions[0].verdict === "AC"));
    const failures = report.negative[0].failures;
    assert.deepEqual(failures.map(row=>row.path),["data/secret/seed-2.in","data/secret/seed-5.in"]);
    assert.equal(failures[0].expected.trim(), "2");
    assert.equal(failures[0].actual.trim(), "1");
    await run(`
      await press('Replay failing case');
      await wait(()=>button('Run saved source'),'run form');
      check($('[aria-label="Standard input"]').value.trim()==='3\\n101','witness input');
      await press('Run saved source');
      await wait(()=>output().includes('Output mismatch'),'replay');
      check(output().includes('line.py'),'bound source');
      check($$('#studio-output pre')[0].textContent.trim()==='1','observed output');
    `);
    await capture("mismatch");
    await size(390,844);
    await run("check(document.documentElement.scrollWidth<=390,'mobile layout'); check(output().includes('Output mismatch'),'mobile result')");
    await capture("mobile");
    await size(1280,1024);
    await run(`
      click('[data-operation="export"]');
      await press('Review package changes');
      await wait(()=>button('Approve saved snapshot'),'human approval');
      check(!button('Generate ZIP'),'export gate');
    `);
    const refused = await fetch(api + "/download?snapshot=" + state.snapshot);
    assert.ok([404,409].includes(refused.status));
    const url = await run(`
      await press('Approve saved snapshot');
      await press('Generate ZIP');
      return (await wait(()=>$('.studio-download'),'download')).href;
    `);
    const response = await fetch(url);
    assert.ok(response.ok);
    assert.match(response.headers.get("content-disposition"), /beacon-ring-domjudge\.zip/);
    writeFileSync(join(out, "beacon-ring-domjudge.zip"), new Uint8Array(await response.arrayBuffer()));
    await capture("export");
    console.log(JSON.stringify({browser,counts:report.counts,failures,verified:report.status,
      beforeApproval:refused.status,download:response.status}));
  } catch(error) {
    await capture("failure");
    console.error(await run("return document.body.innerText.slice(-1200)"));
    throw error;
  }
});
