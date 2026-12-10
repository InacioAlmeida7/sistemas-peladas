function emvField(id: string, value: string): string {
  const length = value.length.toString().padStart(2, "0");
  return `${id}${length}${value}`;
}

function limparTextoAscii(texto: string, maxLen: number): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 .\-@/]/g, "")
    .trim()
    .slice(0, maxLen);
}

export class GeradorPayloadPix {
  static readonly versaoEMV = "01";

  static calcularCRC16(payload: string): string {
    let crc = 0xffff;
    const polynomial = 0x1021;

    for (let i = 0; i < payload.length; i++) {
      crc ^= payload.charCodeAt(i) << 8;
      for (let bit = 0; bit < 8; bit++) {
        if ((crc & 0x8000) !== 0) {
          crc = ((crc << 1) ^ polynomial) & 0xffff;
        } else {
          crc = (crc << 1) & 0xffff;
        }
      }
    }

    return crc.toString(16).toUpperCase().padStart(4, "0");
  }

  static gerarBRCode(params: {
    chavePix: string;
    valor: number;
    descricao?: string;
    nomeRecebedor?: string;
    cidadeRecebedor?: string;
    txid?: string;
  }): string {
    const chave = params.chavePix.trim();
    if (!chave) {
      throw new Error("Chave Pix é obrigatória para gerar o BR Code.");
    }

    if (params.valor < 0) {
      throw new Error("O valor do Pix não pode ser negativo.");
    }

    const nomeRecebedor = limparTextoAscii(params.nomeRecebedor ?? "SISTEMA PELADAS", 25) || "PELADAS";
    const cidade = limparTextoAscii(params.cidadeRecebedor ?? "SERRA", 15) || "SERRA";
    const desc = params.descricao ? limparTextoAscii(params.descricao, 35) : "";
    const txid = limparTextoAscii(params.txid ?? "PELADA01", 25).replace(/\s+/g, "") || "PELADA01";

    const merchantAccount =
      emvField("00", "br.gov.bcb.pix") +
      emvField("01", chave) +
      (desc ? emvField("02", desc) : "");

    const campos = [
      emvField("00", this.versaoEMV),
      emvField("26", merchantAccount),
      emvField("52", "0000"),
      emvField("53", "986"),
      ...(params.valor > 0 ? [emvField("54", params.valor.toFixed(2))] : []),
      emvField("58", "BR"),
      emvField("59", nomeRecebedor),
      emvField("60", cidade),
      emvField("62", emvField("05", txid)),
    ];

    const payloadSemCrc = `${campos.join("")}6304`;
    const crc = this.calcularCRC16(payloadSemCrc);
    return `${payloadSemCrc}${crc}`;
  }
}
