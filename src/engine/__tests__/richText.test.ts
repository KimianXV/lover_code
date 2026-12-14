import { describe, expect, it } from "vitest";
import { parseRichText, stripRichTextTags, validateRichTextSyntax } from "@/engine/richText";

describe("Parser de Efeitos Inline de Texto (Etapa 10.2)", () => {
  it("remove todas as tags inline preservando texto limpo para o Backlog", () => {
    const raw =
      "{shake}Droga...{/shake}{pause=450} rosto {color=#ff4d6d}vermelho{/color} na {wave}Cidade Grande!{/wave}";
    expect(stripRichTextTags(raw)).toBe("Droga... rosto vermelho na Cidade Grande!");
  });

  it("aplica shake, wave, color, pause e speed nos tokens correspondentes", () => {
    const parsed = parseRichText(
      "Oi{pause=600}{speed=slow}{color=#FF0000}{shake}!{/shake}{/color}{/speed} {wave}OK{/wave}"
    );

    expect(parsed.plainText).toBe("Oi! OK");
    expect(parsed.tokens).toHaveLength(6);

    // "!" no índice 2 recebe pause=600, speed=slow (> 2), color=#FF0000 e shake=true
    const bang = parsed.tokens[2];
    expect(bang.char).toBe("!");
    expect(bang.pauseBeforeMs).toBe(600);
    expect(bang.speedFactor).toBeGreaterThan(2);
    expect(bang.color).toBe("#FF0000");
    expect(bang.shake).toBe(true);
    expect(bang.wave).toBe(false);

    // "O" no índice 4 recebe wave=true e velocidade normal
    const letterO = parsed.tokens[4];
    expect(letterO.char).toBe("O");
    expect(letterO.wave).toBe(true);
    expect(letterO.shake).toBe(false);
    expect(letterO.speedFactor).toBe(1);
  });

  it("detecta tags abertas sem fechamento ou valores inválidos de speed", () => {
    expect(validateRichTextSyntax("{shake}Texto sem fechar")).toHaveLength(1);
    expect(validateRichTextSyntax("{speed=turbo}Oi{/speed}")).toHaveLength(1);
    expect(validateRichTextSyntax("{wave}Tudo certo!{/wave}")).toEqual([]);
  });
});
