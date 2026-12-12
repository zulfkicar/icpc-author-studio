// Real Studio browser + filesystem check. Use isolated server configuration and disposable workspaces.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { withStudioBrowser } from "./studio_cdp.mjs";

const base = process.env.ENGINE_UI_BASE, output = process.env.STUDIO_RECOVERY_OUTPUT;
assert.ok(output && process.env.STUDIO_DISPOSABLE === "1");
await withStudioBrowser(base, async ({open,run,shot,send}) => {
  const capture = async name => writeFileSync(join(output,name+".png"),await shot());
  const step = async (name,source) => {
    console.log(name);
    try {
      await run(`
        const tool = label => press(label,'#tools-content');
        const panel = name => click('[data-panel="'+name+'"]');
        const ready = async label => wait(()=>button(label,'#tools-content'),label);
        const has = label => $('#tools-content').textContent.includes(label);
        const select = (el,value) => {el.value=value;el.dispatchEvent(new Event('change'));};
        const confirmAction = async () => {await wait(()=>$('#tool-confirm').open,'confirm');click('#tool-accept');};
      `+source);
      await capture(name);
    } catch (e) {
      await capture('tool-failure');
      console.error(await run("return document.body.innerText.slice(-850)"));
      throw e;
    }
  };
  await open();
  await step('manage',`
    type($('#manual-name'),'Array Peaks '+Date.now().toString().slice(-6));
    type($('#manual-author'),'Dawn & Rain');type($('#manual-label'),'B');
    type($('#manual-idea'),'Count the strict local maxima.');
    $('#manual-create').requestSubmit();
    await wait(()=>window.monaco?.editor.getEditors()[0]?.getModel(),'editor');
    check(monaco.editor.getEditors()[0].getValue().includes('problemid{B}'),'problem label');
    click('#studio-manage');
    await ready('Create folder');
    type($('#tools-content input'),'examples');await tool('Create folder');
    await wait(()=>[...$('#tools-content select')?.options || []].some(o=>o.value==='examples'),'new folder');
    await tool('New file');
    type($('#studio-new-path'),'examples/peaks.py');
    $('#studio-file-form').requestSubmit();
    await wait(()=>$('#studio-file-path').textContent==='examples/peaks.py','new source');
    const ed=monaco.editor.getEditors()[0];
    ed.setValue('print(7)\\n');click('#studio-save');
    await wait(()=>$('#studio-alert').textContent.includes('Saved examples/peaks.py'),'save');
    click('#studio-manage');await ready('Rename or move');
    type($$('#tools-content input')[1],'submissions/accepted/peaks.py');
    await tool('Rename or move');await confirmAction();
    await wait(()=>$('#studio-file-path').textContent==='submissions/accepted/peaks.py','renamed active file');
    await ready('Delete…'); await tool('Delete…'); await wait(()=>$('#tool-confirm').open,'delete confirmation');
    click('#tool-confirm button[value=cancel]');
    check(ed.getValue()==='print(7)\\n','renamed file retained');
  `);
  await step('change-review',`
    click('#tools-close');const ed=monaco.editor.getEditors()[0];
    ed.setValue('print(8)\\n');click('#studio-save');
    await wait(()=>$('#studio-alert').textContent.includes('Saved submissions/accepted/peaks.py'),'second save');
    await command('changes');
    await wait(()=>$('#tools-content details'),'change history');
    $('#tools-content details').open=true; await tool('Switch diff view');
    await ready('Revert edit…');
    check(has('print(7)')&&has('print(8)'),'real diff');
  `);
  await step('file-assistant',`
    await tool('Revert edit…'); await confirmAction();
    await wait(()=>monaco.editor.getEditors()[0].getValue()==='print(7)\\n','reverted file in Monaco');
    panel('chats');await tool('New chat');
    await wait(()=>$('#tools-content select')?.options.length===2,'second chat');
    await ready('Rename chat');
    type($('#tools-content details input'),'Boundary ideas');await tool('Rename chat');
    await wait(()=>has('Boundary ideas'),'renamed chat');
    await wait(()=>$('#tools-content textarea'),'draft ready');
    type($('#tools-content textarea'),'Unsent boundary question');
    panel('overview');panel('chats');
    await wait(()=>$('#tools-content textarea')?.value==='Unsent boundary question','draft saved');
  `);
  await step('snapshots',`
    panel('history');await tool('Save snapshot');
    await ready('Restore files…');await wait(()=>has('No saved turns'),'checkpoints without provider');
    await tool('Restore files…');await wait(()=>$('#tool-confirm').open,'restore confirmation');
    click('#tool-confirm button[value=cancel]');
  `);
  await step('access',`
    panel('mcp');await ready('Save access');
    check(!$('#tools-content input').checked,'viewing access does not opt in');
    click('#tools-content input');$$('#tools-content input[type=checkbox]')[1].click();
    type($('#tools-content textarea'),'submissions/accepted');
    await tool('Save access');
    await wait(()=>has('Workspace access saved'),'scope');
    await tool('Test list_files');
    await wait(()=>has('peaks.py'),'read-only local MCP probe');
    check(!$('#tools-content pre').innerText.includes('problem.yaml'),'roots respected');
  `);
  await step('preferences',`
    panel('preferences');await ready('Save preferences');
    if (!$('[name=reviewWrites]').checked) click('[name=reviewWrites]');
    await tool('Save preferences');
    await wait(()=>has('Preferences saved.'),'preferences');
    check((await json('/api/settings')).reviewWrites,'server value');
    $('#tools-content details').open=true;
  `);
  await step('sample-runs',`
    click('#tools-close'); await press('01.in','#studio-tree');
    await wait(()=>$('#studio-file-path').textContent==='data/sample/01.in','sample file');
    monaco.editor.getEditors()[0].setValue('1\\n');click('#studio-save');
    await wait(()=>$('#studio-alert').textContent.includes('Saved data/sample/01.in'),'saved sample');
    click('[data-operation=run]');await press('Run all samples');
    await wait(()=>output().includes('1 sample runs'),'real sample job');
    check($('[aria-label="Recent runs"]').options.length>=2,'history');
    await press('New run');await wait(()=>$('[aria-label=Runner]'),'runner');
    check($('[aria-label=Runner]').options.length===3,'all runners');
  `);
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await step('narrow-tools',`
    click('#studio-close-output');click('#studio-tools-small');
    select($('#tools-picker'),'files');await ready('Create folder');
    check(document.documentElement.scrollWidth<=390 && $('#tools-page').scrollWidth<=$('#tools-page').clientWidth,'fits mobile');
    check(location.pathname==='/' && !document.querySelector('a[href*="workbench"]'),'one surface');
  `);
  await send("Emulation.clearDeviceMetricsOverride");
  await step("attached-files",`
    click('#tools-close');
    click('[data-layout="chat"]');
    click('#chat-attach');
    check(!$$('#attach-choices input').some(f=>f.value.endsWith('.ans')),'answers omitted');
    $$('#attach-choices input').find(f=>f.value.endsWith('peaks.py')).click();
    click('#attach-apply');
    await wait(()=>$('#collab-composer').value.includes('print(7)'),'saved code in draft');
    check($('#chat-link').checked && $('#chat-link').dataset.slug,'workspace binding');
    check(location.hash.includes('workspace='),'addressable workspace');
  `);
  await send('Page.reload');
  await new Promise(resolve=>setTimeout(resolve,850));
  await step("reopen-draft",`
    await wait(()=>$('#collab-composer').value.includes('print(7)'),'draft survived');
    check($('#manual-title').textContent.startsWith('Array Peaks'),'same problem');
  `);
});
