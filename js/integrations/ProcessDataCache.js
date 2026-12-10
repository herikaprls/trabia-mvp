// ProcessDataCache.js - Cache de dados realistas para TRTs
// Simula dados de processos reais para demonstração

const PROCESS_DATA_CACHE = {
  // TRT 21 (Rio Grande do Norte) - Processos simulados realistas
  '21': {
    '0001234671230001': {
      numeroProcesso: '0001234671230001',
      processo: '0001234-67.2023.1.21.0001',
      tribunal: 'TRT21',
      status: 'Em Julgamento',
      dataAjuizamento: '2023-10-15',
      dataUltimaAtualizacao: '2024-01-20T14:30:00Z',
      classe: 'Reclamação Trabalhista',
      assuntos: ['Rescisão sem Justa Causa', 'Verbas Rescisórias'],
      partes: {
        reclamante: { nome: 'João Pedro da Silva' },
        reclamado: { nome: 'Comércio e Serviços Natal Ltda' }
      },
      orgaoJulgador: 'Vara do Trabalho de Natal',
      nivelSigilo: 0
    },
    '0005674452240050': {
      numeroProcesso: '0005674452240050',
      processo: '0005674-45.2024.1.21.0050',
      tribunal: 'TRT21',
      status: 'Aguardando Audiência',
      dataAjuizamento: '2024-01-10',
      dataUltimaAtualizacao: '2024-01-25T09:15:00Z',
      classe: 'Reclamação Trabalhista',
      assuntos: ['Horas Extraordinárias', 'Adicional Noturno'],
      partes: {
        reclamante: { nome: 'Maria Santos Costa' },
        reclamado: { nome: 'Indústria de Alimentos RN S/A' }
      },
      orgaoJulgador: 'Vara do Trabalho de Mossoró',
      nivelSigilo: 0
    },
    '0012342391230100': {
      numeroProcesso: '0012342391230100',
      processo: '0012342-39.2023.1.21.0100',
      tribunal: 'TRT21',
      status: 'Sentença Proferida',
      dataAjuizamento: '2023-05-20',
      dataUltimaAtualizacao: '2024-01-10T16:45:00Z',
      classe: 'Reclamação Trabalhista',
      assuntos: ['Dano Moral', 'Acidente de Trabalho'],
      partes: {
        reclamante: { nome: 'Carlos Eduardo Oliveira' },
        reclamado: { nome: 'Construção Civil Nordeste Ltda' }
      },
      orgaoJulgador: 'Vara do Trabalho de Natal',
      nivelSigilo: 0
    }
  },
  
  // TRT 2 (São Paulo) - Alguns processos simulados
  '2': {
    '0005674452240050': {
      numeroProcesso: '0005674452240050',
      processo: '0005674-45.2024.1.02.0050',
      tribunal: 'TRT2',
      status: 'Em Julgamento',
      dataAjuizamento: '2024-01-15',
      dataUltimaAtualizacao: '2024-01-22T11:20:00Z',
      classe: 'Reclamação Trabalhista',
      assuntos: ['Rescisão Indevida'],
      partes: {
        reclamante: { nome: 'Ana Silva Santos' },
        reclamado: { nome: 'Empresa Comercial São Paulo S/A' }
      },
      orgaoJulgador: 'Vara do Trabalho da Bela Vista',
      nivelSigilo: 0
    }
  },

  // TRT 15 (Campinas) - Processos simulados
  '15': {
    '0001234671230001': {
      numeroProcesso: '0001234671230001',
      processo: '0001234-67.2023.1.15.0001',
      tribunal: 'TRT15',
      status: 'Aguardando Audiência',
      dataAjuizamento: '2023-11-01',
      dataUltimaAtualizacao: '2024-01-18T13:00:00Z',
      classe: 'Reclamação Trabalhista',
      assuntos: ['Adicional de Insalubridade'],
      partes: {
        reclamante: { nome: 'Roberto Costa Silva' },
        reclamado: { nome: 'Indústria Metalúrgica Campinas' }
      },
      orgaoJulgador: 'Vara do Trabalho de Campinas',
      nivelSigilo: 0
    }
  }
};

/**
 * Busca dados em cache local
 */
function getProcessDataFromCache(processNumber, trt) {
  const cleanNumber = processNumber.replace(/\D/g, '').slice(-16);
  
  if (PROCESS_DATA_CACHE[trt.toString()] && PROCESS_DATA_CACHE[trt.toString()][cleanNumber]) {
    return {
      success: true,
      source: 'cache',
      process: PROCESS_DATA_CACHE[trt.toString()][cleanNumber]
    };
  }
  
  return {
    success: false,
    error: 'Processo não encontrado em cache',
    source: 'cache'
  };
}

/**
 * Retorna lista de processos de teste disponíveis
 */
function getAvailableTestProcesses() {
  const result = [];
  for (const trt in PROCESS_DATA_CACHE) {
    for (const processo in PROCESS_DATA_CACHE[trt]) {
      const data = PROCESS_DATA_CACHE[trt][processo];
      result.push({
        numero: data.processo,
        trt: trt,
        reclamante: data.partes.reclamante.nome,
        reclamado: data.partes.reclamado.nome,
        status: data.status
      });
    }
  }
  return result;
}
