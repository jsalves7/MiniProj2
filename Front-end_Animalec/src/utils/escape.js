// Escapa caracteres especiais de HTML antes de os inserir em templates
// que são passados ao SweetAlert2 (opção `html`).
export const escapeHtml = value =>
  String(value === undefined || value === null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
