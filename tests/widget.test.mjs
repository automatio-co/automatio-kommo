import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const script = await readFile(new URL("../dist/widget/script.js", import.meta.url), "utf8");
const manifest = JSON.parse(await readFile(new URL("../dist/widget/manifest.json", import.meta.url), "utf8"));
const texts = JSON.parse(await readFile(new URL("../dist/widget/i18n/en.json", import.meta.url), "utf8"));
const style = await readFile(new URL("../dist/widget/style.css", import.meta.url), "utf8");

const LEAD = {
  id: 7,
  name: "Office coffee supply",
  custom_fields_values: [
    { field_code: "PHONE", field_name: "Phone", values: [{ value: "+1 555 0100" }] },
    { field_name: "Need", values: [{ value: "40 people" }] },
  ],
  _embedded: { companies: [{ id: 9 }] },
};
const COMPANY = {
  id: 9,
  name: "Blue Bottle Coffee",
  custom_fields_values: [
    { field_code: "WEB", field_name: "Web", values: [{ value: "https://bluebottlecoffee.com" }] },
    { field_code: "EMAIL", field_name: "Email", values: [{ value: "someone@example.com" }] },
  ],
};

const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(check, name) {
  for (let i = 0; i < 200; i += 1) {
    if (check()) {
      return;
    }
    await tick(5);
  }
  assert.fail(`never happened: ${name}`);
}

/** A page as Kommo gives it to a widget, with a fake of Kommo's and of Automatio's API. */
function open({ area = "lcard", id = 7, key = "aut_FAKE", answers = {} } = {}) {
  const dom = new JSDOM('<!doctype html><div id="widgets"></div><div class="modal w1"><div class="widget_settings_block__fields"></div></div>', {
    url: "https://example.kommo.com/leads/detail/7",
    runScripts: "outside-only",
  });
  const { window } = dom;
  const calls = [];
  window.APP = { data: { current_card: { id } } };
  window.AbortSignal.timeout = () => undefined;
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.fetch = async (url, options = {}) => {
    calls.push({ url, ...options, body: options.body && JSON.parse(options.body) });
    const path = `${options.method || "GET"} ${url}`;
    const known = {
      "GET /api/v4/leads/7": LEAD,
      "GET /api/v4/companies/9": COMPANY,
      "POST /api/v4/leads/7/notes": { _embedded: { notes: [{ id: 1 }] } },
      "GET https://automatio.ai/api/v1/me": { capabilities: { agent: { granted: true } } },
      "POST https://automatio.ai/api/v1/agent": { jobId: "job-1", status: "completed", result: "They roast coffee <b>x</b>\nhttps://bluebottlecoffee.com/about", creditsSpent: 12 },
      ...answers,
    }[path];
    const status = known === undefined ? 404 : known.status_ || 200;
    return { ok: status < 300, status, json: async () => known };
  };
  let Widget;
  window.define = (_, factory) => {
    Widget = factory();
  };
  window.eval(script);
  const base = {
    params: { path: "/upl/w1/widget", version: "1.0.0" },
    system: () => ({ area, subdomain: "example", amouser_id: "5" }),
    get_settings: () => ({ api_key: key, widget_code: "w1" }),
    render_template({ body }) {
      window.document.getElementById("widgets").innerHTML = body;
    },
  };
  const widget = Widget.call(base);
  const el = (name) => window.document.getElementById(`automatio-${name}`);
  const press = (name) => el(name).dispatchEvent(new window.Event(name === "form" ? "submit" : "click", { bubbles: true, cancelable: true }));
  return { window, widget, calls, el, press };
}

test("asks about a lead and keeps the answer as a note", async () => {
  const { window, widget, calls, el, press } = open();
  assert.equal(widget.callbacks.render(), true);
  widget.callbacks.render();
  assert.deepEqual([...window.document.querySelectorAll("link")].map((link) => link.getAttribute("href")), ["/upl/w1/widget/style.css?v=1.0.0"]);
  el("question").value = "What do they sell?";
  press("form");
  await until(() => !el("answer").hidden, "answer");

  const start = calls.find((call) => call.url.endsWith("/agent"));
  assert.match(start.body.goal, /Office coffee supply/);
  assert.match(start.body.goal, /Need: 40 people/);
  assert.match(start.body.goal, /Company: Blue Bottle Coffee/);
  assert.match(start.body.goal, /bluebottlecoffee\.com/);
  assert.doesNotMatch(start.body.goal, /555 0100|someone@example\.com/);
  assert.equal(start.headers.Authorization, "Bearer aut_FAKE");
  assert.equal(start.credentials, "omit");

  assert.equal(el("answer-text").querySelector("b"), null);
  assert.equal(el("answer-text").querySelector("a").href, "https://bluebottlecoffee.com/about");

  press("note");
  await until(() => el("done").textContent, "note saved");
  const note = calls.find((call) => call.url.endsWith("/notes"));
  assert.deepEqual(note.body, [{ note_type: "common", params: { text: "They roast coffee <b>x</b>\nhttps://bluebottlecoffee.com/about" }, created_by: 5 }]);
  assert.equal(note.headers.Authorization, undefined);
  assert.equal(el("done").textContent, "Saved as a note on this card.");
  assert.match(window.localStorage.getItem("automatio:example:leads-7"), /job-1/);
  assert.doesNotMatch(JSON.stringify({ ...window.localStorage }), /aut_FAKE|roast/);
});

test("sends nothing of the card when it is not ticked", async () => {
  const { widget, calls, el, press } = open();
  widget.callbacks.render();
  el("include").checked = false;
  el("question").value = "Who sells coffee in Tallinn?";
  press("form");
  await until(() => !el("answer").hidden, "answer");
  assert.equal(calls.length, 1);
  assert.doesNotMatch(calls[0].body.goal, /Office coffee/);
});

test("a note that is refused is said, not shown as saved", async () => {
  const { widget, el, press } = open({ answers: { "POST /api/v4/leads/7/notes": { status_: 403 } } });
  widget.callbacks.render();
  el("question").value = "What do they sell?";
  press("form");
  await until(() => !el("answer").hidden, "answer");
  press("note");
  await until(() => el("done").textContent, "message");
  assert.match(el("done").textContent, /could not be saved/);
  assert.equal(el("note").disabled, false);
});

test("a card that cannot be read starts no task", async () => {
  const { widget, calls, el, press } = open({ answers: { "GET /api/v4/leads/7": { status_: 500 } } });
  widget.callbacks.render();
  el("question").value = "What do they sell?";
  press("form");
  await until(() => !el("no-ticket").hidden, "message");
  assert.equal(calls.some((call) => call.url.includes("automatio.ai")), false);
});

test("draws nothing outside a saved card", () => {
  for (const options of [{ area: "settings" }, { id: 0 }]) {
    const { window, widget } = open(options);
    assert.equal(widget.callbacks.render(), true);
    assert.equal(window.document.querySelector(".automatio-panel"), null);
  }
});

test("saving the settings checks the key, turning the widget off does not", async () => {
  const good = open();
  assert.equal(await good.widget.callbacks.onSave({ active: "Y", fields: { api_key: "aut_FAKE" } }), true);
  const bad = open({ answers: { "GET https://automatio.ai/api/v1/me": { status_: 401 } } });
  await assert.rejects(bad.widget.callbacks.onSave({ active: "Y", fields: { api_key: "aut_FAKE" } }));
  assert.equal(bad.window.document.querySelector(".automatio-key-problem").textContent, "Automatio did not accept this key.");
  assert.equal(bad.widget.callbacks.onSave({ active: "N", fields: {} }), true);
});

test("follows Kommo's rules for a public widget", () => {
  assert.doesNotMatch(script, /console\.|\beval\(|new Function/);
  assert.ok(texts.widget.name.length <= 30 && texts.widget.short_description.length <= 50);
  assert.ok(texts.widget.tour_description.length <= 400);
  assert.doesNotMatch(texts.widget.name, /kommo/i);
  assert.deepEqual(manifest.widget.locale, ["en"]);
  for (const [, selector] of style.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/^([^\s@}][^{]*)\{/gm)) {
    for (const one of selector.split(",")) {
      assert.match(one.trim(), /^(\.automatio-|:root(\[data-color-scheme="dark"\])?$)/);
    }
  }
});
