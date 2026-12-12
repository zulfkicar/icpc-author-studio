/* Secondary workspace actions share Studio's selection and saved revision. */
window.setupWorkspaceTools = function ({ state, api, packageApi, active, local, node, button, hasDraft,
  syncFiles, openFile, openOutput, openAISettings, showNotice, newFile, discuss, openProblems }) {
  const $ = id => document.getElementById(id);
  const dialog = $("workspace-tools"), nav = $("tools-nav"), content = $("tools-content");
  const error = $("tools-error"), confirmBox = $("tool-confirm");
  let page, slug, version = 0;
  const text = (value, cls = "muted") => node("p", value, cls);
  const row = (...items) => { const r = node("div", undefined, "tools-row"); r.append(...items); return r; };
  const field = (label, control) => {
    const wrap = node("label", label);
    if (control.type === "checkbox") { wrap.className = "tool-choice"; wrap.prepend(control); }
    else wrap.append(control);
    return wrap;
  };
  const input = (value = "", type = "text") => Object.assign(node("input"), { type, value });
  const check = on => Object.assign(input("", "checkbox"), { checked: !!on });
  const details = label => { const d = node("details"); d.append(node("summary", label)); return d; };
  function confirmWorkspaceAction(title, detail, action) {
    $("tool-question").textContent = title;
    $("tool-detail").textContent = detail;
    $("tool-accept").textContent = action;
    confirmBox.returnValue = "";
    confirmBox.showModal();
    return new Promise(resolve => { confirmBox.onclose = () => resolve(confirmBox.returnValue === "confirm"); });
  }
  const valid = v => v === version && dialog.open && state.slug === slug;
  const action = (label, callback, cls) => {
    const v = version;
    const control = button(label, async () => {
      if (!valid(v)) return;
      error.textContent = "";
      control.disabled = true;
      try { await callback(); }
      catch (ex) { if (valid(v)) { error.textContent = ex.message; $("tools-page").scrollTop = 0; } }
      finally { control.disabled = false; }
    }, cls);
    return control;
  };
  function leave(fn) { dialog.close(); return fn(); }
  const run = (title, mode) => action(title, () => leave(() => openOutput(mode)));
  const launchSettings = () => leave(openAISettings);
  const guard = (path = "") => {
    if (state.job) throw new Error("Wait for the running operation before changing files.");
    if (hasDraft(path)) throw new Error("Save or resolve drafts affecting this action first. Your edits have been kept.");
  };
  const request = (path, body, method) => {
    if (state.slug !== slug || !dialog.open) throw new Error("The selected workspace changed. Reopen tools.");
    return api(packageApi(path, slug), body, method);
  };
  function overview(box, info) {
    if (!info) {
      box.append(text("Create or open a saved problem to manage files, changes and test results."),
        action("Open problem", () => leave(openProblems), "primary"), action("AI settings", launchSettings));
    } else {
      const paths = info.tree.filter(f => f.type === "file").map(f => f.path);
      const count = exp => paths.filter(p => exp.test(p)).length;
      box.append(node("h3", info.meta.name), text([info.meta.author, info.meta.shortName, info.lastStatus].filter(Boolean).join(" · ")));
      if (info.meta.idea) box.append(text(info.meta.idea, "tools-message"), action("Discuss idea", () => leave(() => discuss(info.meta.idea))));
      box.append(text(count(/^submissions\/accepted\//) + " references · " + count(/^data\/sample\/.*\.in$/) +
        " samples · " + count(/^data\/secret\/.*\.in$/) + " secret cases · " + info.unreviewed + " unreviewed edits"),
        row(run("Tests", "tests"), run("Measure limits", "measure-limits"), run("Verify", "verify"), run("Review & export", "export")),
        text(info.workflow.blocker || "Saved package ready for export."));
      if (info.measuredLimits) box.append(text((info.limitsMeasured ? "Measured" : "Earlier limits") + " · " +
        info.measuredLimits.timeLimitSeconds + " s · " + info.measuredLimits.memoryMb + " MiB"));
      const report = info.lastReport;
      if (report) {
        const d = details("Full verification report · " + (report.snapshot === info.snapshot ? report.status : "outdated"));
        for (const c of report.checks || []) d.append(text(c.name + " · " + c.status + " · " + c.detail, c.status === "fail" ? "warning" : ""));
        for (const k of ["groups", "checkerSelftest", "interactiveSelftest", "spec", "limits", "validator"]) {
          if (report[k]) { const section = details(k); section.append(node("pre", JSON.stringify(report[k], null, 2))); d.append(section); }
        }
        box.append(d);
      }
    }
    box.append(node("h3", "Recent activity"));
    if (state.job) box.append(text(state.job.name + " · " + state.job.slug + " · " + (state.job.phase || "working")));
    const entries = local.read("notices:" + slug, []);
    if (!entries.length) box.append(text("No recent notices in this browser."));
    for (const item of entries) box.append(text(item.at + " · " + item.message));
    if (entries.length) box.append(action("Clear notices", () => { local.write("notices:" + slug, null); return show(page); }));
  }
  function files(box, info) {
    const list = node("select"), target = input(), folder = input();
    for (const f of info.tree) list.append(new Option(f.path + (f.type === "dir" ? "/" : ""), f.path));
    if (active()?.slug === slug && !active().temporary) list.value = active().path;
    const reset = () => { target.value = list.value; };
    list.onchange = reset;
    reset();
    const update = async (path, body, method, moved) => {
      await request(path, body, method);
      await syncFiles(slug, moved);
      return show("files");
    };
    const selected = () => info.tree.find(f => f.path === list.value);
    const add = () => {
      const path = folder.value.trim();
      if (!path) throw new Error("Enter a folder path.");
      guard(path);
      return update("/files", { path, kind: "dir", expectedSnapshot: info.snapshot });
    };
    folder.placeholder = "e.g. editorial/figures";
    box.append(row(action("New file", () => leave(newFile)), action("Reload saved files", async () => { await syncFiles(slug); await show("files"); })),
      field("New folder", folder), action("Create folder", add), field("Saved file or folder", list),
      field("Rename or move to", target), row(action("Open", () => {
        if (selected()?.type !== "file") throw new Error("Choose a file to open.");
        return leave(() => openFile(list.value));
      }), action("Rename or move", async () => {
        const path = list.value, newPath = target.value.trim();
        if (!path || !newPath || path === newPath) throw new Error("Enter a different destination path.");
        guard(path); guard(newPath);
        if (await confirmWorkspaceAction("Move this entry?", path + " → " + newPath + ". Update any references to this path.", "Move")) {
          await update("/files", { path, newPath, expectedSnapshot: info.snapshot }, "PATCH", { path, newPath });
        }
      }), action("Delete…", async () => {
        const path = list.value;
        if (!selected()) return;
        guard(path);
        if (await confirmWorkspaceAction("Delete " + path + "?", selected().type === "dir" ?
          "This permanently removes this folder and all its contents." : "This removes the saved file from this workspace.", "Delete")) {
          await update("/files?path=" + encodeURIComponent(path) + "&snapshot=" + info.snapshot, undefined, "DELETE");
        }
      }, "danger")), text("Paths are relative to this problem. Reload keeps unsaved drafts."));
  }
  async function changes(box, info) {
    const { changes } = await request("/changes");
    const touched = new Set();
    box.append(text("Changes are shown newest first. Review the verified snapshot separately before exporting."),
      row(run("Review saved package", "review"), run("Verify", "verify")));
    const unreviewed = changes.filter(c => !c.reverted && !c.reviewed).reverse();
    if (!changes.length) box.append(text("No edits recorded yet."));
    if (unreviewed.length) box.append(action("Revert unreviewed edits…", async () => {
      guard();
      if (!await confirmWorkspaceAction("Revert " + unreviewed.length + " edits?", "This includes newly added files. Stop at the first conflict.", "Revert edits")) return;
      let snapshot = info.snapshot;
      try {
        for (const c of unreviewed) {
          const r = await request("/changes/" + c.id + "/revert", { expectedSnapshot: snapshot });
          snapshot = r.snapshot;
        }
      } finally { await syncFiles(slug); }
      await show("changes");
    }));
    for (const c of changes.reverse()) {
      const d = details(c.path + " · " + (c.reverted ? "reverted" : c.reviewed ? "reviewed" : c.source) +
        " · +" + c.additions + " −" + c.deletions);
      box.append(d);
      const latest = !c.reverted && !touched.has(c.path);
      if (!c.reverted) touched.add(c.path);
      d.ontoggle = async () => {
        if (!d.isConnected || !d.open || d.dataset.loaded) return;
        d.dataset.loaded = "1";
        const path = "/changes/" + c.id;
        try {
          const [{ diff, before, after }, { hunks }] = await Promise.all([request(path + "/diff"), request(path + "/hunks")]);
          if (!d.isConnected) return;
          const split = node("div", undefined, "tools-pair"), unified = node("pre", diff);
          split.append(node("pre", before || "(empty)"), node("pre", after || "(empty)"));
          split.hidden = true;
          d.append(text(c.at + " · " + c.action), action("Switch diff view", () => {
            unified.hidden = !unified.hidden; split.hidden = !unified.hidden;
          }), unified, split);
          if (!latest) return;
          const save = async (suffix, args) => {
            guard(c.path);
            await request(path + suffix, { ...args, expectedSnapshot: info.snapshot });
            await syncFiles(slug); await show("changes");
          };
          if (hunks.length > 1) {
            const picks = hunks.map(h => {
              const pick = check(true);
              d.append(field("Keep " + h.header, pick), node("pre", h.lines.join("")));
              return pick;
            });
            d.append(action("Keep selected hunks", async () => {
              const selected = picks.flatMap((pick, index) => pick.checked ? [index] : []);
              if (await confirmWorkspaceAction("Apply this selection?", "Unselected hunks in " + c.path + " will be reverted.", "Apply selection")) await save("/apply-hunks", { selected });
            }));
          }
          d.append(action("Revert edit…", async () => {
            if (await confirmWorkspaceAction("Revert this edit?", c.before == null ? "This removes the new file " + c.path : "Return " + c.path + " to its previous contents.", "Revert")) await save("/revert");
          }));
        } catch (ex) { d.dataset.loaded = ""; d.append(text(ex.message, "warning")); }
      };
    }
  }
  async function preferences(box) {
    const s = await api("/api/settings"), managed = s.managedProviderFields || [];
    const controls = new Map();
    const group = (label, entries) => {
      const section = details(label);
      for (const [name, title, type = "number", min = 0, max] of entries) {
        const control = type === "checkbox" ? check(s[name]) : input(type === "password" ? "" : s[name] ?? "", type);
        control.name = name;
        control.disabled = managed.includes(name);
        if (type === "number") Object.assign(control, { min, max: max ?? "", step: name.includes("Price") || name === "temperature" ? "any" : 1, required: true });
        if (type === "password") Object.assign(control, { autocomplete: "new-password", placeholder: "Leave blank to keep the current value" });
        controls.set(name, control);
        section.append(field(title + (control.disabled ? " · managed by server" : ""), control));
      }
      box.append(section);
      return section;
    };
    box.append(row(action("AI settings", launchSettings)), text("Chat provider and model selection are in AI settings. These advanced options apply across local problems."));
    group("Code runners", [
      ["isolateUrl","Isolate URL","url"], ["isolateToken","Isolate token","password"],
      ["judge0Url","Judge0 URL","url"], ["judge0Token","Judge0 token","password"]
    ]).append(text("A remote run sends saved source and input to the selected server. Use trusted endpoints only."));
    group("File assistant", [
      ["reviewWrites","Ask before every file write or deletion","checkbox"],
      ["temperature","Temperature","number",0,2],["maxToolRounds","Tool rounds","number",1,64],
      ["maxRetries","Retries","number",0,8],["requestTimeoutSeconds","Timeout in seconds","number",10],
      ["contextBudgetTokens","Context budget","number",1000],["modelWindowTokens","Model window","number",1000],
      ["maxOutputTokens","Output limit (also caps new Studio chats)","number",1],
      ["summaryTriggerTokens","Summarize after this many tokens","number",50],["summaryKeepMessages","Recent messages to retain","number",1],
      ["inputPricePerMillion","Input USD per million tokens"],["outputPricePerMillion","Output USD per million tokens"]
    ]);
    group("Fallback model", [["fallbackModel","Model ID","text"],["fallbackBaseUrl","Base URL","url"],
      ["fallbackApiKey","API key","password"]]);
    const clear = group("Saved credentials", [
      ["clearKey","Remove OpenAI-compatible key","checkbox","hasKey","apiKey"],
      ["clearOpenRouterKey","Remove OpenRouter key","checkbox","hasOpenRouterKey","openrouterApiKey"],
      ["clearOpenCodeKey","Remove OpenCode key","checkbox","hasOpenCodeKey","opencodeApiKey"],
      ["clearFallbackKey","Remove fallback key","checkbox","hasFallbackKey","fallbackApiKey"],
      ["clearJudge0Token","Remove Judge0 token","checkbox","hasJudge0Token","judge0Token"],
      ["clearIsolateToken","Remove Isolate token","checkbox","hasIsolateToken","isolateToken"]
    ].filter(([, , , flag, key]) => s[flag] && !managed.includes(key)));
    if (clear.children.length === 1) clear.append(text("No locally saved credentials."));
    box.append(action("Save preferences", async () => {
      const update = {};
      for (const [name, control] of controls) {
        if (control.disabled) continue;
        if (!control.checkValidity()) { control.closest("details").open = true; control.reportValidity(); return; }
        const value = control.type === "number" ? control.valueAsNumber : control.type === "checkbox" ? control.checked : control.value.trim();
        if (value !== s[name] && (s[name] !== undefined || value)) update[name] = value;
      }
      if (Object.keys(update).some(k => k.startsWith("clear")) && !await confirmWorkspaceAction("Remove saved credentials?", "This affects all workspaces on this server.", "Remove and save")) return;
      if (update.fallbackBaseUrl && !update.fallbackApiKey) throw new Error("Enter a separate key for the new fallback endpoint.");
      await api("/api/settings", update);
      window.dispatchEvent(new Event("studio-provider-saved"));
      await show("preferences");
      content.prepend(text("Preferences saved."));
    }, "primary"));
  }
  async function mcp(box) {
    const {consent, tools} = await request("/mcp?studio=1");
    const enabled = check(consent.enabled), roots = node("textarea"), opts = {}, output = node("pre");
    roots.value = consent.roots.join("\n");
    box.append(text("Control which saved files external MCP clients may read for this problem."),
      field("Enable workspace MCP access", enabled), field("Allowed paths · one per line, . for all files", roots));
    for (const t of tools) {
      const allow = opts[t.name] = check(consent.tools[t.name]);
      const arg = input(t.name === "read_file" ? "problem.yaml" : "problem");
      const key = t.inputSchema?.required?.[0];
      const test = action("Test " + t.name, async () => {
        const result = await request("/mcp/test", {tool:t.name, arguments:key ? {[key]:arg.value} : {}});
        output.textContent = JSON.stringify(result.response, null, 2);
        output.scrollIntoView({ block: "nearest" });
      });
      test.disabled = !consent.enabled || !consent.tools[t.name];
      box.append(field(t.name, allow), text(t.description));
      if (key) box.append(field(key, arg));
      box.append(test);
    }
    box.append(action("Save access", async () => {
      const paths = roots.value.split("\n").map(p => p.trim()).filter(Boolean);
      if (!paths.length || paths.some(p => /[\\:]|^[/~]|(^|\/)\.\.(\/|$)/.test(p))) throw new Error("Enter relative paths inside this workspace.");
      await request("/mcp", { enabled:enabled.checked, roots:paths, tools:Object.fromEntries(Object.entries(opts).map(([n,v])=>[n,v.checked])) });
      await show("mcp"); content.prepend(text("Workspace access saved."));
    }, "primary"), output);
  }
  async function chatSelector(box) {
    const index = await request("/chats");
    const choice = node("select"), key = "file-chat:" + slug;
    const saved = local.read(key);
    for (const c of index.chats) choice.append(new Option(c.title + " · " + c.messageCount, c.id));
    choice.value = index.chats.some(c => c.id === saved) ? saved : index.activeChat;
    choice.onchange = () => { local.write(key, choice.value); show(page); };
    if (index.chats.length > 4) {
      const search = input("", "search");
      search.oninput = () => {
        for (const item of choice.options) item.hidden = !item.text.toLowerCase().includes(search.value.trim().toLowerCase());
      };
      box.append(field("Find conversation",search));
    }
    box.append(field("Saved conversation", choice));
    return choice.value;
  }
  async function history(box) {
    const id = await chatSelector(box), path = "/chats/" + id + "/history";
    const {snapshots} = await request("/snapshots?chatId=" + id);
    box.append(node("h3","Saved file snapshots"), text("Snapshots include saved files only. The latest 20 are kept per conversation."),
      action("Save snapshot", async () => {
        await request("/snapshots", { chatId:id, expectedSnapshot:state.info.snapshot }); await show("history");
      }));
    for (const s of snapshots) box.append(row(text(s.at + " · " + Math.ceil(s.size/1024) + " KiB"), action("Restore files…", async () => {
      guard();
      if (!await confirmWorkspaceAction("Replace this problem’s files?", "Restore " + s.at + ". Files added since then will be removed. This cannot be undone without another snapshot.", "Restore files")) return;
      await request("/snapshots/restore", { chatId:id, snapshotId:s.id, expectedSnapshot:state.info.snapshot });
      await syncFiles(slug); await show("history");
    })));
    box.append(node("h3","Conversation checkpoints"));
    const result = await request(path);
    if (!result.history.length) box.append(text("No saved turns in this conversation."));
    for (const c of result.history) box.append(text(c.createdAt + " · " + c.messages + " messages"), text(c.lastUser),
      action("Open as new chat", async () => {
        const result = await request(path + "/" + encodeURIComponent(c.checkpointId) + "/restore", {copy:true});
        local.write("file-chat:" + slug, result.chatId); await show("chats");
      }));
  }
  async function chats(box, info) {
    const id = await chatSelector(box), chatPath = "/chats/" + id;
    const [data, settings] = await Promise.all([request(chatPath), api("/api/settings")]);
    const key = "file-chat:" + slug, draftKey = key + ":" + id, jobKey = key + ":job";
    const name = input(data.title), manage = details("Manage conversation");
    manage.append(field("Name",name),row(action("Rename chat", async () => {
      await request(chatPath, {title:name.value.trim()}, "PATCH"); await show("chats");
    }),action("Delete chat…", async () => {
      if (!await confirmWorkspaceAction("Delete this chat?", "This permanently removes “" + data.title + "” and its conversation history.", "Delete")) return;
      await request(chatPath, undefined, "DELETE"); local.write(key,null); await show("chats");
    },"danger")));
    box.append(row(action("New chat", async () => {
      const chat = await request("/chats", {}); local.write(key,chat.id); await show("chats");
    }), action("Checkpoints", () => show("history")), action("Refresh", () => show("chats"))), manage);
    if (data.plan?.steps.length) {
      const plan = details("Plan · " + data.plan.steps.length + " steps");
      for (const step of data.plan.steps) plan.append(text(step.status.replaceAll("_"," ") + " · " + step.title));
      box.append(plan);
    }
    const log = node("div", undefined, "tools-log");
    for (const m of data.messages) {
      if (m.role === "tool" || m.tool_calls?.length) {
        const tool = details(m.role === "tool" ? "Tool result" : "Tool calls");
        tool.append(node("pre",m.role === "tool" ? m.content : JSON.stringify(m.tool_calls,null,2)));
        log.append(tool);
      }
      if (["assistant","user"].includes(m.role) && m.content) log.append(node("strong",m.role === "user"?"You":"Assistant"),text(m.content,"tools-message"));
    }
    box.append(log);
    log.scrollTop = log.scrollHeight;
    const v = version, owner = slug;
    async function watch(jobId) {
      const status = text("Working…"), stop = action("Stop", () => api("/api/jobs/" + jobId + "/cancel", {}));
      box.append(row(status,stop));
      while (valid(v)) {
        const job = await api("/api/jobs/" + jobId);
        if (!valid(v)) return;
        if (job.slug !== owner) throw new Error("This task belongs to a different workspace.");
        if (job.state !== "running") {
          local.write(jobKey,null); await syncFiles(owner);
          if (!valid(v)) return;
          await show("chats");
          if (job.state !== "done") error.textContent = job.error || "Stopped.";
          return;
        }
        const last = job.events.at(-1);
        status.textContent = last ? last.kind + " · " + (last.data?.name || last.at) : "Working…";
        await new Promise(resolve=>setTimeout(resolve,600));
      }
    }
    const pendingJob = local.read(jobKey);
    if (pendingJob) {
      try { await watch(pendingJob); }
      catch (e) { if (e.status === 404) local.write(jobKey,null); throw e; }
      return;
    }
    const provider = node("select");
    const enabled = settings.liveOverride ?? settings.engineLiveModel;
    if (settings.hasOpenRouterKey) provider.append(new Option("OpenRouter · " + settings.openrouterModel,"openrouter"));
    if (settings.hasKey) provider.append(new Option("OpenAI compatible · " + settings.model,"custom"));
    if (settings.hasOpenCodeKey) provider.append(new Option("OpenCode Console","opencode"),new Option("OpenCode Go","opencode-go"));
    const preferred = local.read(draftKey + ":provider", local.legacy("authorAgent.provider"));
    if ([...provider.options].some(o=>o.value===preferred)) provider.value = preferred;
    if (provider.value) box.append(field("Provider",provider));
    if (!enabled || !provider.value) box.append(text("Set up a live provider to send a message. You can still read saved chats and write drafts."),action("Configure AI",launchSettings));
    async function send(path, body) {
      guard();
      if (!enabled || !provider.value) throw new Error("Configure live AI first.");
      const job = await request(path, { ...body, provider:provider.value });
      local.write(draftKey + ":provider",provider.value);
      local.write(jobKey, job.id);
      if (body.message) local.write(draftKey,null);
      if (valid(v)) await show("chats");
    }
    if (data.pending?.length) {
      const questions = [], actions = [];
      for (const item of data.pending) {
        const p = item.value;
        if (p.type === "clarification") {
          if (p.context) box.append(text(p.context));
          for (const q of p.questions || []) {
            const a = node("textarea"); a.placeholder = p.recommended || "";
            questions.push(a); box.append(field(q,a));
          }
        } else {
          const requests = p.action_requests || [p];
          actions.push(...requests); box.append(node("pre",JSON.stringify(requests,null,2)));
        }
      }
      const resume = body => send(chatPath + "/resume",body);
      if (questions.length) box.append(action("Submit answers",()=>resume({clarification:{answers:questions.map(a=>a.value)}})));
      else {
        const decide = type => resume({decisions:data.pending.some(i=>i.value.action_requests) ?
          {decisions:actions.map(()=>({type}))} : Object.fromEntries(data.pending.map(i=>[i.id,{type}]))});
        box.append(row(action("Approve listed actions",()=>decide("approve")), action("Reject all",()=>decide("reject"))));
      }
      return;
    }
    box.append(text("The file assistant can read and edit this problem’s saved files. Use a model that supports tool calls."));
    const mode = node("select"), message = node("textarea"), pins = details("Attach saved files");
    for (const m of ["Author","Debug","Review"]) mode.append(new Option(m,m.toLowerCase()));
    const draft = local.read(draftKey,{});
    message.rows=4; message.value=draft.message || ""; mode.value=draft.mode || "author";
    const choices = new Map();
    for (const file of info.tree.filter(f=>f.type==="file" && f.text && !/^data\/(?!sample\/)|\.ans$/i.test(f.path))) {
      const pick = check(draft.paths?.includes(file.path)); choices.set(file.path,pick); pins.append(field(file.path,pick));
    }
    const form = node("form");
    const read = () => ({chatId:id, message:message.value, mode:mode.value, context:[...choices].filter(([,c])=>c.checked).map(([path])=>path)});
    form.oninput = () => { const d=read();local.write(draftKey,{message:d.message,mode:d.mode,paths:d.context}); };
    const mentions = node("div",undefined,"tools-row");
    message.oninput = () => {
      mentions.replaceChildren();
      const match = message.value.slice(0,message.selectionStart).match(/(?:^|\s)@([^\s@]*)$/);
      if (!match) return;
      const end = message.selectionStart;
      for (const [path,pick] of [...choices].filter(([p])=>p.toLowerCase().includes(match[1].toLowerCase())).slice(0,6)) {
        mentions.append(action(path, () => {
          pick.checked = true;
          message.setRangeText("@" + path + " ",end-match[1].length-1,end,"end");
          mentions.replaceChildren(); form.oninput(); message.focus();
        }));
      }
    };
    message.placeholder = "Type @ to attach a saved file";
    form.onsubmit = event=>event.preventDefault();
    const sendButton = action("Send to file assistant", async () => {
      const d=read();
      if (!d.message.trim()) throw new Error("Write a message first.");
      if (d.context.length>25) throw new Error("Attach up to 25 files.");
      await send("/chat",d);
    },"primary");
    sendButton.disabled = !enabled || !provider.value;
    form.append(field("Mode",mode),pins,field("Message",message),mentions,
      text(settings.reviewWrites ? "File writes require your review." : "Edits are automatic. Deletions and exports require approval. Change write approval in Preferences.", "warning"),
      sendButton);
    box.append(form);
  }
  function guide(box) {
    for (const [title,body] of [
      ["Write a statement","Create a problem and choose Edit sections. Save the draft and edit the sample input in the tree."],
      ["Add programs","New file suggests paths for references, wrong solutions, validators and generators. Only run trusted code."],
      ["Build tests","Tests runs the generator with one integer seed per invocation. Inspect previews, save inputs and build expected answers."],
      ["Investigate","Run individual cases or all samples. Measure limits in Verify and replay failures from the report."],
      ["Release","Verify the saved package, review its changes and explicitly approve the current revision in Export ZIP."],
      ["Keyboard","Alt+P opens a problem. Alt+O finds a file. Alt+K opens Commands. Ctrl+S saves. Alt+R opens Run. F2 renames the problem outside the editor."]
    ]) box.append(node("h3",title),text(body));
  }
  async function show(name = "overview") {
    const v = ++version;
    page = name; slug = state.slug;
    if (!dialog.open) dialog.showModal();
    $("tools-owner").textContent = state.info?.meta.name || "Author Studio";
    const picker = $("tools-picker");
    picker.replaceChildren();
    for (const tab of nav.children) {
      tab.disabled = !slug && !["guide","preferences","overview"].includes(tab.dataset.panel);
      tab.setAttribute("aria-pressed",String(name===tab.dataset.panel));
      const option = new Option(tab.textContent,tab.dataset.panel);
      option.disabled = tab.disabled;
      picker.append(option);
    }
    picker.value = name;
    picker.onchange = () => show(picker.value);
    const selected = nav.querySelector('[aria-pressed="true"]');
    selected.scrollIntoView({block:"nearest",inline:"nearest"});
    error.textContent = "";
    const box=node("div",undefined,"tools-stack");
    content.replaceChildren(node("h3",selected.textContent),box);
    $("tools-page").scrollTop=0;
    try {
      if (name==="guide") return guide(box);
      if (name==="preferences") return await preferences(box);
      if (!slug && name!=="overview") { box.append(text("Open a saved problem to use this tool."),action("Open problem",()=>leave(openProblems)));return; }
      const info=slug ? await request("/studio") : null;
      if (!valid(v)) return;
      if (name==="files") files(box,info);
      else if (name==="changes") await changes(box,info);
      else if (name==="chats") await chats(box,info);
      else if (name==="history") await history(box);
      else if (name==="mcp") await mcp(box);
      else overview(box,info);
    } catch (ex) { if (valid(v)) error.textContent=ex.message; }
  }
  for (const tab of nav.children) tab.onclick=()=>show(tab.dataset.panel);
  $("tools-close").onclick=()=>dialog.close();
  dialog.onclose=()=>{ if (!dialog.open) { version++; content.replaceChildren(); } };
  return show;
};
