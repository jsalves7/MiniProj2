// Endereço da API. Em Docker é definido na construção (VUE_APP_API_URL).
const API_URL = process.env.VUE_APP_API_URL || "http://localhost:8080";
export default API_URL;
