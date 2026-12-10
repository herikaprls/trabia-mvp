// DatajudIntegration.js - Integração Real com API Pública Datajud CNJ

class DatajudIntegration {
  constructor() {
    this.apiBaseUrl = 'https://api-publica.datajud.cnj.jus.br';
    this.trtAliases = {
      '0': 'api_publica_tst',
      '1': 'api_publica_trt1', '2': 'api_publica_trt2', '3': 'api_publica_trt3',
      '4': 'api_publica_trt4', '5': 'api_publica_trt5', '6': 'api_publica_trt6',
      '7': 'api_publica_trt7', '8': 'api_publica_trt8', '9': 'api_publica_trt9',
      '10': 'api_publica_trt10', '11': 'api_publica_trt11', '12': 'api_publica_trt12',
      '13': 'api_publica_trt13', '14': 'api_publica_trt14', '15': 'api_publica_trt15',
      '16': 'api_publica_trt16', '17': 'api_publica_trt17', '18': 'api_publica_trt18',
      '19': 'api_publica_trt19', '20': 'api_publica_trt20', '21': 'api_publica_trt21',
      '22': 'api_publica_trt22', '23': 'api_publica_trt23', '24': 'api_publica_trt24'
    };
    this.timeout = 10000;
  }

  async queryProcess(processNumber, trt) {
    try {
      const cleanNumber = processNumber.replace(/\D/g, '').slice(-16);
      const alias = this.trtAliases[trt.toString()];
      
      if (!alias) {
        return { success: false, error: 'TRT não encontrado', source: 'datajud' };
      }

      const url = `${this.apiBaseUrl}/${alias}/_search`;
      const query = {
        query: { match: { numeroProcesso: cleanNumber } },
        size: 1
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(query),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.hits.total.value === 0) {
        return {
          success: false,
          error: 'Processo não encontrado na base de dados',
          source: 'datajud'
        };
      }

      const processo = data.hits.hits[0]._source;
      return {
        success: true,
        source: 'datajud',
        process: this._formatProcessData(processo)
      };

    } catch (error) {
      console.error('Datajud error:', error);
      return {
        success: false,
        error: error.name === 'AbortError' ? 'Timeout na consulta' : error.message,
        source: 'datajud'
      };
    }
  }

  _formatProcessData(raw) {
    const partes = this._extractParties(raw);
    const ultimoMovimento = raw.movimentos && raw.movimentos.length > 0
      ? raw.movimentos[raw.movimentos.length - 1]
      : null;

    return {
      numeroProcesso: raw.numeroProcesso,
      processo: this._formatProcessNumber(raw.numeroProcesso),
      tribunal: raw.tribunal,
      status: ultimoMovimento?.nome || 'Sem informação',
      dataAjuizamento: raw.dataAjuizamento ? new Date(raw.dataAjuizamento).toLocaleDateString('pt-BR') : '',
      dataUltimaAtualizacao: raw.dataHoraUltimaAtualizacao,
      classe: raw.classe?.nome || '',
      assuntos: raw.assuntos || [],
      partes: partes,
      orgaoJulgador: raw.orgaoJulgador?.nome || '',
      movimentos: raw.movimentos || [],
      nivelSigilo: raw.nivelSigilo || 0
    };
  }

  _extractParties(raw) {
    return {
      reclamante: this._extractParty(raw, 'autor') || { nome: 'Não informado' },
      reclamado: this._extractParty(raw, 'reu') || { nome: 'Não informado' }
    };
  }

  _extractParty(raw, role) {
    if (raw.partes && Array.isArray(raw.partes)) {
      const party = raw.partes.find(p => p.role === role || p.tipo === role);
      if (party) return { nome: party.nome || party.nomeFantasia || 'Não informado' };
    }
    return null;
  }

  _formatProcessNumber(numeroProcesso) {
    const num = numeroProcesso.padStart(20, '0');
    const sequential = num.substring(0, 7);
    const digit = num.substring(7, 9);
    const year = num.substring(9, 13);
    const segment = num.substring(13, 14);
    const trt = num.substring(14, 16);
    const origin = num.substring(16, 20);
    return `${sequential}-${digit}.${year}.${segment}.${trt}.${origin}`;
  }
}
