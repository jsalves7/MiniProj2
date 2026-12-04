// Só devolve URLs http/https, pelo que qualquer outro valor (por exemplo "javascript:")
// dá "#", para que um registo mal formado na base nunca vire uma ligação executável.
export const safeUrl = value =>
  /^https?:\/\//i.test(String(value === undefined || value === null ? "" : value).trim())
    ? String(value).trim()
    : "#";
