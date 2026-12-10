/**
 * PetitionTypeManager
 * 
 * Manages petition types in the Brazilian Labor Justice system (JT).
 * Provides definitions, validation, and guidance for different petition types
 * in labor court proceedings.
 */

class PetitionTypeManager {
  constructor() {
    this.types = this._initializePetitionTypes();
  }

  /**
   * Initialize all petition type definitions
   * @private
   * @returns {Object} Object containing all petition type definitions
   */
  _initializePetitionTypes() {
    return {
      RECLAMACAO_INICIAL: {
        name: 'Reclamação Inicial',
        code: 'RECLAMACAO_INICIAL',
        description: 'Initial complaint filed by claimant to start labor court proceedings',
        detailedDescription: 'A Reclamação Inicial é a peça processual que inicia o processo no Juizado da Justiça do Trabalho. Deve conter as informações das partes, período de trabalho, fatos que originaram o conflito e fundamentos jurídicos para reivindicação.',
        requirements: [
          'Claimant info (name, CPF, address)',
          'Defendant info (name, CNPJ, address)',
          'Employment dates (start and end)',
          'Position held',
          'Detailed claim description',
          'Specific requests (pedidos)'
        ],
        formSections: [
          'Partes',
          'Período Laboral',
          'Fatos',
          'Fundamentos Jurídicos',
          'Pedido'
        ],
        timeline: 'Can be filed anytime to initiate proceedings',
        validProcessStatus: ['OPEN', 'INITIAL'],
        nextSteps: ['CONTESTACAO', 'RECURSO_ORDINARIO'],
        typicalArguments: [
          'Violation of labor rights',
          'Unpaid wages or benefits',
          'Wrongful termination',
          'Working conditions violations',
          'Non-compliance with labor legislation'
        ],
        timeframe: {
          duration: '2-3 years typically',
          deadline: 'No strict deadline, initiates proceedings'
        },
        successFactors: [
          'Clear and detailed documentation',
          'Proper identification of parties',
          'Specific and reasonable requests',
          'Valid legal grounds',
          'All required information complete'
        ]
      },
      
      CONTRARRAZAO: {
        name: 'Contrarrazão',
        code: 'CONTRARRAZAO',
        description: 'Response to defendant\'s answer filed by claimant after defendant responds',
        detailedDescription: 'A Contrarrazão é a oportunidade do reclamante responder aos argumentos apresentados pelo reclamado em sua contestação, reforçando os fundamentos jurídicos da reclamação inicial.',
        requirements: [
          'Response to defendant\'s specific arguments',
          'Reinforcement of original legal grounds',
          'New evidence if applicable',
          'Reiteration of requests',
          'Reference to defendant\'s contestation'
        ],
        formSections: [
          'Resposta aos Argumentos',
          'Fundamentos Contra',
          'Novas Provas',
          'Pedido Reiterado'
        ],
        timeline: 'Filed after defendant\'s contestation response',
        validProcessStatus: ['CONTESTACAO_RECEBIDA', 'EM_INSTRUCAO'],
        nextSteps: ['AUDIENCIA', 'SENTENCA'],
        typicalArguments: [
          'Refutation of defendant\'s claims',
          'Presentation of counter-evidence',
          'Legal jurisprudence supporting claimant',
          'Technical rebuttals',
          'Witness credibility challenges'
        ],
        timeframe: {
          duration: 'Response period typically 15 days',
          deadline: '15 days after receipt of contestation'
        },
        successFactors: [
          'Direct response to each defendant argument',
          'Presentation of supporting evidence',
          'Clear legal citations',
          'Logical argumentation',
          'Timely filing'
        ]
      },
      
      AGRAVO: {
        name: 'Agravo',
        code: 'AGRAVO',
        description: 'Challenge to judicial procedural decision filed to appeal unfavorable rulings',
        detailedDescription: 'O Agravo é um recurso utilizado para contestar decisões interlocutórias (decisões processuais que não encerram o processo). Permite que a parte prejudicada peça ao tribunal que revise a decisão do juiz.',
        requirements: [
          'Reference to appealed decision (number, date)',
          'Clear reason why decision is wrong',
          'Legal grounds for revision',
          'Identification of prejudice caused',
          'Specific request for reversal'
        ],
        formSections: [
          'Decisão Agravada',
          'Fundamentação',
          'Prejuízo Causado',
          'Pedido de Reforma'
        ],
        timeline: 'Filed within 15 days after unfavorable procedural decision',
        validProcessStatus: ['EM_INSTRUCAO', 'JULGAMENTO_PENDENTE'],
        nextSteps: ['RECURSOS_SUPERIORES'],
        typicalArguments: [
          'Procedural violation by lower court',
          'Misapplication of procedural law',
          'Abuse of authority',
          'Violation of due process',
          'Insufficient legal grounds for decision'
        ],
        timeframe: {
          duration: '30-60 days for appellate review',
          deadline: '15 days after notification of decision'
        },
        successFactors: [
          'Clear demonstration of error in decision',
          'Proper legal citations',
          'Timely filing',
          'Identification of concrete prejudice',
          'Appeal to competent court'
        ]
      },
      
      RECURSO_ORDINARIO: {
        name: 'Recurso Ordinário',
        code: 'RECURSO_ORDINARIO',
        description: 'Ordinary appeal filed after first instance judgment to challenge sentencing decision',
        detailedDescription: 'O Recurso Ordinário é o recurso cabível contra sentença de primeira instância que seja contrária aos interesses da parte. Deve fundamentar os erros cometidos pelo juiz na aplicação da lei ou na análise das provas.',
        requirements: [
          'First judgment reference (case number, date, judge)',
          'Appeal grounds (legal errors)',
          'Proof of prejudice to appellant',
          'Complete legal argumentation',
          'Specific requests for revision'
        ],
        formSections: [
          'Sentença Recorrida',
          'Fundamentos do Recurso',
          'Questões Jurídicas',
          'Pedido'
        ],
        timeline: 'Filed within 30 days after first instance sentence',
        validProcessStatus: ['SENTENCA_PROFERIDA', 'POS_SENTENCA'],
        nextSteps: ['TRIBUNAL_RECURSO', 'RECURSO_ESPECIAL'],
        typicalArguments: [
          'Misinterpretation of labor legislation',
          'Insufficient analysis of evidence',
          'Erroneous application of burden of proof',
          'Contradiction with higher court precedent',
          'Manifestly wrong legal conclusion'
        ],
        timeframe: {
          duration: '60-90 days for appellate judgment',
          deadline: '30 days after sentence notification'
        },
        successFactors: [
          'Clear identification of legal errors',
          'Strong jurisprudence support',
          'Complete evidence presentation',
          'Compelling legal arguments',
          'Proper procedural compliance'
        ]
      },
      
      EMBARGOS: {
        name: 'Embargos',
        code: 'EMBARGOS',
        description: 'Procedural objection filed to challenge procedural defects and violations',
        detailedDescription: 'Os Embargos são uma ação autônoma destinada a impugnar procedimentos viciados ou decisões manifestamente injustas. Pode ser utilizado para alegar nulidade processual ou abuso de autoridade.',
        requirements: [
          'Identification of procedural defect or violation',
          'Evidence of prejudice caused',
          'Legal basis for challenge',
          'Demonstration of nullity or abuse',
          'Request for appropriate remedy'
        ],
        formSections: [
          'Vício Processual',
          'Prejuízo Causado',
          'Fundamentos Legais',
          'Pedido de Nulidade'
        ],
        timeline: 'Filed when procedural violation occurs or is discovered',
        validProcessStatus: ['EM_QUALQUER_ETAPA'],
        nextSteps: ['CONTINUACAO_PROCESSO', 'RECURSOS_SUPERIORES'],
        typicalArguments: [
          'Violation of due process',
          'Improper notification',
          'Incompetent court jurisdiction',
          'Abuse of authority',
          'Violation of procedural deadlines'
        ],
        timeframe: {
          duration: 'Variable depending on nature of violation',
          deadline: 'Within 30 days of discovery of violation'
        },
        successFactors: [
          'Clear proof of procedural violation',
          'Demonstration of prejudice',
          'Proper legal characterization',
          'Timely filing',
          'Complete documentation of defect'
        ]
      }
    };
  }

  /**
   * Get a specific petition type definition
   * @param {string} typeName - Name or code of the petition type
   * @returns {Object|null} Petition type definition or null if not found
   */
  getType(typeName) {
    const normalizedName = this._normalizeName(typeName);
    return this.types[normalizedName] || null;
  }

  /**
   * Get all petition types
   * @returns {Array<Object>} Array of all petition type definitions
   */
  getAll() {
    return Object.values(this.types);
  }

  /**
   * Get required fields for a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {Array<string>|null} Array of required fields or null if type not found
   */
  getRequirements(typeName) {
    const type = this.getType(typeName);
    return type ? type.requirements : null;
  }

  /**
   * Get form sections structure for a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {Array<string>|null} Array of form sections or null if type not found
   */
  getFormSections(typeName) {
    const type = this.getType(typeName);
    return type ? type.formSections : null;
  }

  /**
   * Validate if a petition type is valid and exists
   * @param {string} typeName - Name or code to validate
   * @returns {boolean} True if type exists, false otherwise
   */
  validateType(typeName) {
    return this.getType(typeName) !== null;
  }

  /**
   * Get timeline/deadline information for filing a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {string|null} Timeline description or null if type not found
   */
  getTimeline(typeName) {
    const type = this.getType(typeName);
    return type ? type.timeline : null;
  }

  /**
   * Get strategic guidance text for a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {Object|null} Guidance object with description and factors or null
   */
  getGuidance(typeName) {
    const type = this.getType(typeName);
    if (!type) return null;

    return {
      description: type.detailedDescription,
      typicalArguments: type.typicalArguments,
      timeframe: type.timeframe,
      successFactors: type.successFactors,
      nextSteps: type.nextSteps
    };
  }

  /**
   * Check if a petition type can be filed at a given process status
   * @param {string} typeName - Name or code of the petition type
   * @param {string} processStatus - Current status of the process
   * @returns {boolean} True if filing is legal at this stage
   */
  canFile(typeName, processStatus) {
    const type = this.getType(typeName);
    if (!type) return false;

    // Handle special case for EM_QUALQUER_ETAPA (Embargos can be filed at any stage)
    if (type.validProcessStatus.includes('EM_QUALQUER_ETAPA')) {
      return true;
    }

    return type.validProcessStatus.includes(processStatus);
  }

  /**
   * Validate if current process status allows filing a petition type
   * @param {string} typeName - Name or code of the petition type
   * @param {string} currentStatus - Current status of the case
   * @returns {Object} Validation result with status and message
   */
  validateProcessStatus(typeName, currentStatus) {
    const type = this.getType(typeName);
    
    if (!type) {
      return {
        valid: false,
        message: `Petition type "${typeName}" not found.`
      };
    }

    if (!currentStatus || currentStatus.trim() === '') {
      return {
        valid: false,
        message: 'Process status is required for validation.'
      };
    }

    // Check if filing is allowed at this stage
    if (type.validProcessStatus.includes('EM_QUALQUER_ETAPA') || 
        type.validProcessStatus.includes(currentStatus)) {
      return {
        valid: true,
        message: `${type.name} can be filed at this stage (${currentStatus}).`,
        type: type.name,
        allowedAt: type.validProcessStatus
      };
    }

    return {
      valid: false,
      message: `${type.name} cannot be filed when process is in "${currentStatus}" status. Valid statuses are: ${type.validProcessStatus.join(', ')}`,
      type: type.name,
      allowedAt: type.validProcessStatus
    };
  }

  /**
   * Get suggested next petition types after current type
   * @param {string} currentType - Name or code of current petition type
   * @returns {Array<Object>|null} Array of next possible petition types with details
   */
  getValidNextSteps(currentType) {
    const type = this.getType(currentType);
    if (!type) return null;

    return type.nextSteps.map(nextTypeCode => {
      const nextType = this.types[nextTypeCode];
      return {
        code: nextType.code,
        name: nextType.name,
        description: nextType.description,
        timeline: nextType.timeline
      };
    });
  }

  /**
   * Get user-friendly description of a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {string|null} Description or null if type not found
   */
  getDescription(typeName) {
    const type = this.getType(typeName);
    return type ? type.description : null;
  }

  /**
   * Get typical legal arguments used for a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {Array<string>|null} Array of typical arguments or null
   */
  getTypicalArguments(typeName) {
    const type = this.getType(typeName);
    return type ? type.typicalArguments : null;
  }

  /**
   * Get timeframe and deadline information for a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {Object|null} Timeframe object with duration and deadline
   */
  getTimeframe(typeName) {
    const type = this.getType(typeName);
    return type ? type.timeframe : null;
  }

  /**
   * Get success factors for a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {Array<string>|null} Array of success factors or null
   */
  getSuccessFactors(typeName) {
    const type = this.getType(typeName);
    return type ? type.successFactors : null;
  }

  /**
   * Normalize petition type name to match internal code
   * @private
   * @param {string} name - Name or code to normalize
   * @returns {string} Normalized code
   */
  _normalizeName(name) {
    if (!name || typeof name !== 'string') return '';
    
    // If already a valid code, return as is
    if (this.types[name]) return name;

    // Convert to uppercase and replace spaces with underscores
    const normalized = name
      .toUpperCase()
      .replace(/\s+/g, '_')
      .replace(/[àáâãäåèéêëìíîïòóôõöùúûüýÿñç]/gi, (char) => {
        const accents = {
          'À': 'A', 'Á': 'A', 'Â': 'A', 'Ã': 'A', 'Ä': 'A', 'Å': 'A',
          'È': 'E', 'É': 'E', 'Ê': 'E', 'Ë': 'E',
          'Ì': 'I', 'Í': 'I', 'Î': 'I', 'Ï': 'I',
          'Ò': 'O', 'Ó': 'O', 'Ô': 'O', 'Õ': 'O', 'Ö': 'O',
          'Ù': 'U', 'Ú': 'U', 'Û': 'U', 'Ü': 'U',
          'Ý': 'Y', 'Ÿ': 'Y', 'Ñ': 'N', 'Ç': 'C',
          'à': 'a', 'á': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a', 'å': 'a',
          'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e',
          'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i',
          'ò': 'o', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ö': 'o',
          'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u',
          'ý': 'y', 'ÿ': 'y', 'ñ': 'n', 'ç': 'c'
        };
        return accents[char] || char;
      });

    return normalized;
  }

  /**
   * Get complete information object for a petition type
   * @param {string} typeName - Name or code of the petition type
   * @returns {Object|null} Complete petition type information or null
   */
  getCompleteInfo(typeName) {
    const type = this.getType(typeName);
    if (!type) return null;

    return {
      name: type.name,
      code: type.code,
      description: type.description,
      detailedDescription: type.detailedDescription,
      requirements: type.requirements,
      formSections: type.formSections,
      timeline: type.timeline,
      validProcessStatus: type.validProcessStatus,
      nextSteps: type.nextSteps,
      typicalArguments: type.typicalArguments,
      timeframe: type.timeframe,
      successFactors: type.successFactors
    };
  }

  /**
   * Get all petition types as a formatted list for UI display
   * @returns {Array<Object>} Array of petition types with essential info for display
   */
  getTypesList() {
    return Object.values(this.types).map(type => ({
      name: type.name,
      code: type.code,
      description: type.description,
      timeline: type.timeline
    }));
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PetitionTypeManager;
}
