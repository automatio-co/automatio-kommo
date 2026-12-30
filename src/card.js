/** Reads the open card and writes a note into it, with the rights of the person who has it open. */
(function (root) {
  "use strict";

  const AREAS = { lcard: "leads", ccard: "contacts", comcard: "companies" };
  /** Phone numbers and mail addresses stay in Kommo. */
  const LEFT_OUT = ["PHONE", "EMAIL", "IM"];
  const NAMES = { leads: "Lead", contacts: "Contact", companies: "Company" };

  async function api(path, body) {
    const response = await root.fetch(`/api/v4/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "X-Requested-With": "XMLHttpRequest", ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
      signal: root.AbortSignal.timeout(20000),
    });
    if (!response.ok || response.status === 204) {
      throw new Error(`Kommo answered ${response.status}`);
    }
    return response.json();
  }

  function fieldLines(entity) {
    return (entity.custom_fields_values || [])
      .filter((field) => !LEFT_OUT.includes(field.field_code))
      .map((field) => {
        const values = (field.values || []).map((item) => item.value);
        const texts = values.filter((value) => typeof value === "string" && value.trim());
        return texts.length ? `${field.field_name}: ${texts.join(", ")}` : "";
      })
      .filter(Boolean);
  }

  function describe(kind, entity, company) {
    const lines = [`${NAMES[kind]}: ${entity.name}`, ...fieldLines(entity)];
    if (company) {
      lines.push(`Company: ${company.name}`, ...fieldLines(company));
    }
    return lines.join("\n");
  }

  function open(area, id, userId) {
    const kind = AREAS[area];
    if (!kind || !(Number(id) > 0)) {
      return null;
    }

    async function load() {
      const entity = await api(`${kind}/${id}`);
      const linked = kind === "companies" ? null : ((entity._embedded || {}).companies || [])[0];
      // The person may see the lead and not its company. The question then goes without the company.
      const company = linked ? await api(`companies/${linked.id}`).catch(() => null) : null;
      return { subject: "", text: describe(kind, entity, company) };
    }

    return {
      id: `${kind}-${id}`,
      load,
      // Without an author Kommo writes "Robot" on the note.
      addNote: (text) =>
        api(`${kind}/${id}/notes`, [{ note_type: "common", params: { text }, ...(Number(userId) > 0 && { created_by: Number(userId) }) }]),
    };
  }

  root.AutomatioCard = { open, describe };
})(root);
