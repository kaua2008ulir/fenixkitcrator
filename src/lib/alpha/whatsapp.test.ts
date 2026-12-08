import { describe, expect, it } from "vitest";
import { newProject } from "./project";
import { quoteMessage, WHATSAPP_NUMBER, whatsAppQuoteUrl } from "./whatsapp";

describe("Alpha Kits quote", () => {
  it("uses the commercial WhatsApp number supplied by the owner", () => {
    expect(WHATSAPP_NUMBER).toBe("5524981086102");
    expect(whatsAppQuoteUrl(newProject("Uniforme teste"))).toMatch(/^https:\/\/wa\.me\/5524981086102\?text=/);
  });
  it("includes the project name and explains that the preview is sent separately", () => {
    const message = quoteMessage(newProject("Uniforme teste"));
    expect(message).toContain("Projeto: Uniforme teste");
    expect(message).toContain("A prévia do uniforme será enviada em seguida");
  });
});
