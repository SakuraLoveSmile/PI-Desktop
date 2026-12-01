import assert from "node:assert/strict";

// Observe actual boot phases across a reload; scope the layer-only check to a
// separate shell so macOS can also verify the frameless recovery controls.
export async function checkStartupChrome(cdp, waitFor) {
  const { identifier } = await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: `
    window.bootChrome = {};
    const observer = new MutationObserver(() => {
      const splash = document.querySelector(".app-shell > .startup-splash");
      const backdrop = splash?.parentElement.querySelector(".app-scenic-backdrop");
      if (!backdrop) return;
      const phase = splash.classList.contains("is-exiting") ? "exiting" : "loading";
      const css = getComputedStyle(backdrop);
      window.bootChrome[phase] = { visibility: css.visibility, transition: css.transitionProperty };
    });
    observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "data-splash-phase"] });
    window.stopBootProbe = () => observer.disconnect();
  ` });
  try {
    await cdp.send("Page.reload");
    await waitFor(() => cdp.evaluate(`window.bootChrome?.loading && document.querySelector(".main-pane") !== null &&
      !document.querySelector(".startup-splash")`), "boot chrome ready");
    const actual = await cdp.evaluate(`(() => {
      window.stopBootProbe();
      const shell = document.createElement("div");
      shell.className = "app-shell has-startup-recovery";
      shell.innerHTML = '<div class="startup-recovery"></div><div class="window-controls"></div>';
      document.body.append(shell);
      const above = Number(getComputedStyle(shell.lastElementChild).zIndex) >
        Number(getComputedStyle(shell.firstElementChild).zIndex);
      shell.remove();
      return { phases: window.bootChrome, platform: document.documentElement.dataset.platform,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, above };
    })()`);
    assert.ok(actual.above, "recovery controls paint above the recovery surface");
    if (actual.platform === "darwin") {
      assert.equal(actual.phases.loading.visibility, "hidden");
      if (!actual.reducedMotion) {
        assert.equal(actual.phases.exiting?.visibility, "visible");
        assert.equal(actual.phases.exiting?.transition, "opacity");
      }
    }
  } finally {
    await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  }
}

// Use Blink's affected-element count instead of a machine-dependent frame budget.
// The extra descendants have flat geometry so they only add work if a toggle
// invalidates chat styles throughout the subtree.
export async function checkSidebarStyleScope(cdp, waitFor) {
  const leafCount = 2048;
  const fixtureId = "sidebar-style-probe";
  const trace = [];
  let complete = false;
  const receive = ({ data }) => {
    const { method, params } = JSON.parse(data);
    if (method === "Tracing.dataCollected") {
      for (const event of params.value) {
        if (event.name === "sidebar-style-start" || event.name === "UpdateLayoutTree") trace.push(event);
      }
    }
    if (method === "Tracing.tracingComplete") complete = true;
  };

  const motionMatches = (duration, easing) => cdp.evaluate(`(() => {
    const probe = document.getElementById("${fixtureId}");
    const expected = document.createElement("span");
    expected.style.transition = "width var(--motion-duration-${duration}) var(--motion-ease-${easing})";
    probe.append(expected);
    const reference = getComputedStyle(expected);
    const matches = [...probe.querySelectorAll(".thread-content, .home-stack-inner, .composer-stack")]
      .every(el => {
        const style = getComputedStyle(el);
        return style.transitionProperty === "width" &&
          style.transitionDuration === reference.transitionDuration &&
          style.transitionTimingFunction === reference.transitionTimingFunction;
      });
    expected.remove();
    return matches;
  })()`);

  await cdp.evaluate(`(() => {
    const probe = document.createElement("div");
    probe.id = "${fixtureId}";
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:1px;height:1px;overflow:hidden";
    probe.innerHTML = '<div class="thread-content">' + "<span>x</span>".repeat(${leafCount}) +
      '</div><div class="home-stack-inner"></div><div class="composer-stack"></div>';
    document.querySelector(".main-pane").append(probe);
    return probe.offsetWidth;
  })()`);
  try {
    assert(await motionMatches("normal", "out"), "expanded chat bands follow the entrance motion");
    await cdp.evaluate(`document.querySelector('.sidebar [data-nav="toggle-sidebar"]').click()`);
    await waitFor(() => cdp.evaluate(`!document.querySelector(".sidebar")`), "sidebar exit");
    assert(await motionMatches("fast", "in"), "collapsed chat bands follow the exit motion");

    cdp.ws.addEventListener("message", receive);
    await cdp.send("Tracing.start", { categories: "devtools.timeline,blink.user_timing" });
    try {
      await cdp.evaluate(`(() => {
        const button = document.querySelector(".ct-collapsed .ct-lead button");
        button.focus();
        performance.mark("sidebar-style-start");
        button.click();
      })()`);
      await waitFor(() => cdp.evaluate(`!!document.querySelector(".sidebar:not(.is-entering)")`), "sidebar entrance");
    } finally {
      await cdp.send("Tracing.end");
    }
    await waitFor(() => complete, "sidebar style trace");
    const start = trace.find(event => event.name === "sidebar-style-start");
    assert.ok(start, "renderer mark in the sidebar-open trace");
    const affected = trace.filter(event => event.name === "UpdateLayoutTree" && event.ts >= start.ts &&
      event.pid === start.pid && event.tid === start.tid).map(event => event.args?.elementCount)
      .filter(Number.isFinite);
    assert.ok(affected.length, "renderer reported style recalculation work");
    assert.ok(Math.max(...affected) < leafCount,
      `sidebar open restyled the chat subtree (${Math.max(...affected)} elements in one pass)`);
    console.log(`PASS sidebar open kept style recalculation below the ${leafCount}-element chat subtree (max ${Math.max(...affected)})`);
  } finally {
    cdp.ws.removeEventListener("message", receive);
    await cdp.evaluate(`document.getElementById("${fixtureId}").remove()`);
  }
}
