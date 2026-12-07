import type { AlphaProject } from "./project";

/** Commercial WhatsApp supplied by the Alpha Kits owner. Digits only for wa.me. */
export const WHATSAPP_NUMBER = "5524981086102";

export function quoteMessage(project: AlphaProject) {
  const colors = [...new Set(Object.values(project.p).filter((part) => part.v).map((part) => part.c.toUpperCase()))].join(", ");
  const elements = project.e.length
    ? project.e.map((element) => element.t || (element.k === "sh" ? "Escudo vetorial" : element.role === "crest" ? "Escudo" : element.role === "sponsor" ? "Patrocínio" : "Imagem")).join(", ")
    : "Nenhum";
  return [
    "Olá! Quero solicitar um orçamento na Alpha Kits.",
    "",
    `Projeto: ${project.name}`,
    "Modelo: Kit completo",
    `Cores: ${colors || "Não informadas"}`,
    `Elementos: ${elements}`,
    `Estampas aplicadas: ${project.pr.length}`,
    "",
    "A prévia do uniforme será enviada em seguida por este WhatsApp.",
  ].join("\n");
}

export function whatsAppQuoteUrl(project: AlphaProject) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(quoteMessage(project))}`;
}
