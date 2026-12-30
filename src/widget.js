/** The widget as Kommo loads it: a panel on lead, contact and company cards, and the key check in the settings. */
return function () {
  const self = this;
  const own = { panel: null };
  const WORDS = {
    role: "a person who works in sales and looks at a card in the CRM",
    person: "the person",
    record: "CRM card",
    source: "Other people wrote parts of it.",
  };

  const apiKey = () => String(self.get_settings().api_key || "").trim();

  function close() {
    if (own.panel) {
      own.panel.dispose();
      own.panel = null;
    }
  }

  /** The panel looks its parts up by short names. They are searched inside the widget only. */
  function part(box) {
    return {
      body: box,
      getElementById: (id) => box.querySelector(`#automatio-${id}`),
      querySelectorAll: (selector) => box.querySelectorAll(selector),
      createElement: (name) => document.createElement(name),
      createTextNode: (text) => document.createTextNode(text),
      execCommand: (name) => document.execCommand(name),
    };
  }

  /** Kommo does not load a widget's styles by itself. The version makes the browser drop an old copy. */
  function loadStyle() {
    if (document.getElementById("automatio-style")) {
      return;
    }
    const link = document.createElement("link");
    link.id = "automatio-style";
    link.rel = "stylesheet";
    link.href = `${self.params.cdn_path || self.params.path}/style.css?v=${self.params.version}`;
    document.head.append(link);
  }

  function openPanel(box, card) {
    const account = self.system().subdomain;
    own.panel = root.AutomatioPanel.createPanel(part(box), {
      ticketId: card.id,
      words: WORDS,
      store: root.AutomatioTask.createStore(window.localStorage, `automatio:${account}:`),
      request: root.AutomatioKey.createRequest(apiKey),
      loadTicket: card.load,
      addNote: (text) =>
        card.addNote(text).then(
          () => ({ done: true, message: "Saved as a note on this card." }),
          () => ({
            done: false,
            message: "The note could not be saved. You may not have the right to change this card. Copy the answer instead.",
          })
        ),
    });
  }

  function showProblem(text) {
    const fields = document.querySelector(`.modal.${self.get_settings().widget_code} .widget_settings_block__fields`);
    if (!fields) {
      return;
    }
    const old = fields.querySelector(".automatio-key-problem");
    const line = old || document.createElement("p");
    line.className = "automatio-key-problem";
    line.setAttribute("role", "alert");
    line.textContent = text;
    if (!old) {
      fields.append(line);
    }
  }

  this.callbacks = {
    render() {
      close();
      const current = (window.APP && window.APP.data && window.APP.data.current_card) || {};
      const system = self.system();
      const card = root.AutomatioCard.open(system.area, current.id, system.amouser_id);
      if (!card) {
        return true;
      }
      loadStyle();
      self.render_template({
        caption: { class_name: "automatio-caption" },
        body: root.AutomatioView,
        render: "",
      });
      const box = document.querySelector(".automatio-panel");
      if (box) {
        openPanel(box, card);
      }
      return true;
    },
    init: () => true,
    bind_actions: () => true,
    settings: () => true,
    onSave(form) {
      const typed = form && form.fields && form.fields.api_key;
      if (form && form.active === "N") {
        return true;
      }
      return root.AutomatioKey.checkKey(String(typed || apiKey()).trim()).then((problem) => {
        showProblem(problem);
        if (problem) {
          throw new Error(problem);
        }
        return true;
      });
    },
    destroy: close,
  };
  return this;
};
