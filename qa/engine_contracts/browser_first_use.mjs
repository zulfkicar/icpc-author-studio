// First-use regression on a dedicated server with an empty workspace root.
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { withStudioBrowser, pause } from "./studio_cdp.mjs";

const {ENGINE_UI_BASE: base, STUDIO_RECOVERY_OUTPUT: out, STUDIO_DISPOSABLE: disposable} = process.env;
assert.ok(disposable === "1" && out);
mkdirSync(out, {recursive:true});
await withStudioBrowser(base,async ({open,send,run,shot})=>{
  const capture = async name => { await pause(250); writeFileSync(join(out, name+".png"),await shot()); };
  const size = async (width,height) => {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
    await pause(300);
    await run("check(document.documentElement.scrollWidth<=innerWidth,'viewport overflow')");
  };
  await send("Network.enable");
  await send("Network.setBlockedURLs", {urls: ["*/api/engine/*"]});
  await open();
  const step = async (name,source)=>{
    try { await run(source);console.log(name); }
    catch(e){await capture('onboarding-error'); console.log(await run("return document.body.innerText.slice(-900)")); throw e;}
  };
  await size(1366,860);
  await step('Welcome and tool detection',`
    await wait(()=>$('#tool-summary').textContent,'detected');
    check($('#manual-example').getClientRects().length,'example visible');
  `);
  await capture('welcome');
  await size(390,844);await capture("welcome-narrow");
  await step("Check setup",`
    click('#open-setup');
    await wait(()=>$('#studio-checklist').open,'setup');
    check($('#check-items').children.length===4,'four tool checks');
    $('#studio-checklist').close();
  `);
  await size(1280,900);
  await step("Save the first statement without writing LaTeX",`
    type($('#manual-name'),'Night Trains');
    $('#manual-create').requestSubmit();
    await wait(()=>!$('#statement-sections').hidden,'opened');
    check($('#progress-next').textContent.includes('Write statement'),'next field');
    click('#progress-next');
    await wait(()=>$('#section-dialog').open,'statement fields');
    for (const [id,value] of Object.entries({task:'Count trains that depart before noon.',input:'Read a departure hour.',output:'Print one before noon, otherwise zero.',bounds:'The hour is an integer between 0 and 23.'})) type($('#section-'+id),value);
    click('#save-sections');
    await wait(()=>$('#progress-next').textContent.includes('Add sample input'),'saved statement');
    click('#progress-next');
    await wait(()=>$('#studio-file-path').textContent==='data/sample/01.in','open sample');
    click('#progress-open');
    check($('#check-items').children.length===11,'all steps');
  `);
  await capture('checklist');
  await step("Open a real copy",`
    $('#studio-checklist').close();click('#studio-create');click('#manual-example');
    await wait(()=>$('.studio-generator'),'generator');
    check($$('.studio-generator input')[1].value==='5','five seeds');
    check($('#manual-title').textContent==='Beacon Ring','opened project');
    check($('#studio-file-path').textContent.endsWith('/line.py'),'wrong solution');
  `);
  await size(320,800);await capture('test-builder-small');
  await size(390,844);await capture('test-builder-narrow');
  await size(1280,900);
  await step("Use real generated cases and advance to verification",`
    $('.studio-generator').requestSubmit();await press('Save 5 new tests');
    await wait(()=>$('#progress-next').textContent.includes('Build answers'),'next answers');
    click('#progress-next');await press('Build expected answers');
    await wait(()=>output().includes('6 answer file(s) written'),'generated');
    await press('Measure limits');await press('Measure saved package');
    await wait(()=>output().includes('Limits measured'),'measured');
    click('#progress-next');await press('Verify saved package');
    await wait(()=>output().includes('Package verified'),'verified');
    check($('#progress-next').textContent.includes('Review changes'),'review next');
    await press('Review & export ZIP');await press('Review package changes');
    await wait(()=>button('Approve saved snapshot'),'gate');
    check(!button('Generate ZIP'),'approval still required');
  `);
  await step("New example leaves original unchanged",`
    const original=await json('/api/workspaces/beacon-ring/studio');
    click('#studio-create');click('#manual-example');
    await wait(()=>$('#chat-link').dataset.slug==='beacon-ring-2','separate copy');
    const previous=await json('/api/workspaces/beacon-ring/studio');
    check(previous.snapshot===original.snapshot && previous.lastStatus==='verified','original saved');
  `);
});
