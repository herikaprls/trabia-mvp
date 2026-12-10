/**
 * DocumentGenerator.js
 * 
 * Manages document generation for legal petitions in Brazilian Labor Justice system.
 * Handles petition creation, badge management, context integration, template management,
 * document export, and validation.
 */

/**
 * DocumentGenerator class for creating and managing legal documents
 * @class DocumentGenerator
 */
class DocumentGenerator {
  /**
   * Initialize DocumentGenerator with required managers
   * @param {PetitionTypeManager} petitionTypeManager - Manager for petition type definitions
   * @param {ProcessManager} processManager - Manager for process data
   * @param {Object} trabiIntegration - TRABIA integration module for precedent data
   * @throws {Error} If required managers are not provided
   */
  constructor(petitionTypeManager, processManager, trabiIntegration) {
    if (!petitionTypeManager || !processManager) {
      throw new Error('PetitionTypeManager and ProcessManager are required for DocumentGenerator initialization');
    }

    this.petitionTypeManager = petitionTypeManager;
    this.processManager = processManager;
    this.trabiIntegration = trabiIntegration || {};
    
    this.templatesLibrary = this._initializeTemplatesLibrary();
    this.badgeRegistry = this._initializeBadgeRegistry();
    this.documentCache = new Map();
  }

  /**
   * Initialize templates library with document templates
   * @private
   * @returns {Object} Templates library with petition type templates
   */
  _initializeTemplatesLibrary() {
    return {
      RECLAMACAO_INICIAL: {
        name: 'Reclamação Inicial',
        sections: [
          'header',
          'partes',
          'periodo_laboral',
          'fatos',
          'fundamentos_juridicos',
          'pedido',
          'assinatura'
        ],
        requiredFields: [
          'claimantName',
          'claimantCPF',
          'claimantAddress',
          'defendantName',
          'defendantCNPJ',
          'defendantAddress',
          'startDate',
          'endDate',
          'position',
          'claimDescription',
          'specificRequests'
        ],
        placeholders: {
          '{{CLAIMANT_NAME}}': 'Nome do reclamante',
          '{{CLAIMANT_CPF}}': 'CPF do reclamante',
          '{{CLAIMANT_ADDRESS}}': 'Endereço do reclamante',
          '{{DEFENDANT_NAME}}': 'Nome da empresa reclamada',
          '{{DEFENDANT_CNPJ}}': 'CNPJ da empresa reclamada',
          '{{DEFENDANT_ADDRESS}}': 'Endereço da empresa reclamada',
          '{{START_DATE}}': 'Data de início do trabalho',
          '{{END_DATE}}': 'Data de término do trabalho',
          '{{POSITION}}': 'Cargo desempenhado',
          '{{CLAIM_DESCRIPTION}}': 'Descrição da reclamação',
          '{{SPECIFIC_REQUESTS}}': 'Pedidos específicos'
        }
      },
      CONTRAURAZAO: {
        name: 'Contrarrazão',
        sections: [
          'header',
          'partes',
          'introducao',
          'defesa_argumentos',
          'contraponto_juridico',
          'pedido_contrario',
          'assinatura'
        ],
        requiredFields: [
          'defendantName',
          'defendantAddress',
          'claimantName',
          'responseArguments',
          'legalCounter',
          'counterRequest'
        ],
        placeholders: {
          '{{DEFENDANT_NAME}}': 'Nome do reclamado',
          '{{DEFENDANT_ADDRESS}}': 'Endereço do reclamado',
          '{{CLAIMANT_NAME}}': 'Nome do reclamante',
          '{{RESPONSE_ARGUMENTS}}': 'Argumentos de defesa',
          '{{LEGAL_COUNTER}}': 'Contraponto jurídico',
          '{{COUNTER_REQUEST}}': 'Pedido contrário'
        }
      },
      AGRAVO: {
        name: 'Agravo',
        sections: [
          'header',
          'partes',
          'decisao_agravada',
          'argumentos_agravo',
          'fundamentos_juridicos',
          'pedido_reforma',
          'assinatura'
        ],
        requiredFields: [
          'claimantName',
          'claimantAddress',
          'agrievedDecision',
          'aggrieveArguments',
          'legalBasis',
          'reformRequest'
        ],
        placeholders: {
          '{{CLAIMANT_NAME}}': 'Nome do agravante',
          '{{CLAIMANT_ADDRESS}}': 'Endereço do agravante',
          '{{AGGRIEVED_DECISION}}': 'Decisão agravada',
          '{{AGGRIEVE_ARGUMENTS}}': 'Argumentos de agravo',
          '{{LEGAL_BASIS}}': 'Fundamentos jurídicos',
          '{{REFORM_REQUEST}}': 'Pedido de reforma'
        }
      },
      RECURSO_ORDINARIO: {
        name: 'Recurso Ordinário',
        sections: [
          'header',
          'partes',
          'decisao_recorrida',
          'razoes_recursais',
          'fundamentos_juridicos',
          'pedido_reforma',
          'assinatura'
        ],
        requiredFields: [
          'claimantName',
          'claimantAddress',
          'challengedDecision',
          'recurseReasons',
          'legalBasis',
          'reformRequest'
        ],
        placeholders: {
          '{{CLAIMANT_NAME}}': 'Nome do recorrente',
          '{{CLAIMANT_ADDRESS}}': 'Endereço do recorrente',
          '{{CHALLENGED_DECISION}}': 'Decisão recorrida',
          '{{RECURSE_REASONS}}': 'Razões do recurso',
          '{{LEGAL_BASIS}}': 'Fundamentos jurídicos',
          '{{REFORM_REQUEST}}': 'Pedido de reforma'
        }
      },
      EMBARGOS: {
        name: 'Embargos',
        sections: [
          'header',
          'partes',
          'decisao_embargada',
          'argumentos_embargos',
          'jurisprudencia',
          'pedido_reforma',
          'assinatura'
        ],
        requiredFields: [
          'claimantName',
          'claimantAddress',
          'embargoedDecision',
          'embargoArguments',
          'jurisprudence',
          'reformRequest'
        ],
        placeholders: {
          '{{CLAIMANT_NAME}}': 'Nome do embargante',
          '{{CLAIMANT_ADDRESS}}': 'Endereço do embargante',
          '{{EMBARGOED_DECISION}}': 'Decisão embargada',
          '{{EMBARGO_ARGUMENTS}}': 'Argumentos de embargos',
          '{{JURISPRUDENCE}}': 'Jurisprudência aplicável',
          '{{REFORM_REQUEST}}': 'Pedido de reforma'
        }
      }
    };
  }

  /**
   * Initialize badge registry with badge types and metadata
   * @private
   * @returns {Object} Badge registry with types and information
   */
  _initializeBadgeRegistry() {
    return {
      REVISAR: {
        type: 'REVISAR',
        label: '[REVISAR]',
        description: 'Section requires manual review',
        color: 'warning',
        priority: 'high',
        contexts: ['missing-info', 'incomplete-section', 'needs-clarification']
      },
      TRABIA: {
        type: 'TRABIA',
        label: '[TRABIA]',
        description: 'Section enhanced with TRABIA jurisprudence data',
        color: 'info',
        priority: 'medium',
        contexts: ['precedent-added', 'jurisprudence-enhanced']
      },
      CONTEXTO: {
        type: 'CONTEXTO',
        label: '[CONTEXTO]',
        description: 'Section populated with process context',
        color: 'success',
        priority: 'medium',
        contexts: ['context-injected', 'process-data-added']
      }
    };
  }

  /**
   * Generate a petition document
   * @param {string} petitionType - Type of petition (RECLAMACAO_INICIAL, CONTRAURAZAO, etc.)
   * @param {Object} formData - Form data with petition content
   * @param {Object} [processContext] - Optional process context data
   * @returns {Object} Generated document with metadata
   * @throws {Error} If petitionType is invalid or required fields are missing
   */
  generatePetition(petitionType, formData, processContext = null) {
    const normalizedType = this._normalizeType(petitionType);
    const template = this.loadTemplate(normalizedType);

    if (!template) {
      throw new Error(`Invalid petition type: ${petitionType}`);
    }

    let document = {
      type: normalizedType,
      template: template.name,
      timestamp: new Date().toISOString(),
      formData: { ...formData },
      content: '',
      metadata: {
        sections: [],
        badges: [],
        missingFields: []
      }
    };

    // Validate mandatory fields
    const missingFields = this.checkMandatoryFields(formData, template.requiredFields);
    if (missingFields.length > 0) {
      document.metadata.missingFields = missingFields;
    }

    // Build document content
    document.content = this._buildDocumentContent(template, formData, normalizedType);

    // Inject process context if provided
    if (processContext) {
      document = this.injectProcessContext(document, processContext);
    }

    // Cache the document
    this.documentCache.set(document.timestamp, document);

    return document;
  }

  /**
   * Generate Reclamação Inicial (initial petition)
   * @param {Object} formData - Form data for initial petition
   * @param {Object} [processContext] - Optional process context
   * @returns {Object} Generated Reclamação Inicial document
   */
  generateReclamaçãoInicial(formData, processContext = null) {
    return this.generatePetition('RECLAMACAO_INICIAL', formData, processContext);
  }

  /**
   * Generate Contrarrazão (response to appeal)
   * @param {Object} formData - Form data for response
   * @param {Object} [processContext] - Optional process context
   * @returns {Object} Generated Contrarrazão document
   */
  generateContrarrazão(formData, processContext = null) {
    return this.generatePetition('CONTRAURAZAO', formData, processContext);
  }

  /**
   * Generate Agravo (challenge to decision)
   * @param {Object} formData - Form data for challenge
   * @param {Object} [processContext] - Optional process context
   * @returns {Object} Generated Agravo document
   */
  generateAgravo(formData, processContext = null) {
    return this.generatePetition('AGRAVO', formData, processContext);
  }

  /**
   * Generate Recurso Ordinário (ordinary appeal)
   * @param {Object} formData - Form data for appeal
   * @param {Object} [processContext] - Optional process context
   * @returns {Object} Generated Recurso Ordinário document
   */
  generateRecursoOrdinário(formData, processContext = null) {
    return this.generatePetition('RECURSO_ORDINARIO', formData, processContext);
  }

  /**
   * Generate Embargos (objection)
   * @param {Object} formData - Form data for objection
   * @param {Object} [processContext] - Optional process context
   * @returns {Object} Generated Embargos document
   */
  generateEmbargos(formData, processContext = null) {
    return this.generatePetition('EMBARGOS', formData, processContext);
  }

  /**
   * Build document content from template and form data
   * @private
   * @param {Object} template - Document template
   * @param {Object} formData - Form data
   * @param {string} petitionType - Petition type
   * @returns {string} Formatted document content
   */
  _buildDocumentContent(template, formData, petitionType) {
    let content = '';

    for (const section of template.sections) {
      content += this._buildSection(section, template, formData);
    }

    return content;
  }

  /**
   * Build individual document section
   * @private
   * @param {string} sectionName - Section name
   * @param {Object} template - Document template
   * @param {Object} formData - Form data
   * @returns {string} Formatted section content
   */
  _buildSection(sectionName, template, formData) {
    let sectionContent = '';

    switch (sectionName) {
      case 'header':
        sectionContent = this._buildHeader(formData);
        break;
      case 'partes':
        sectionContent = this._buildParties(formData);
        break;
      case 'periodo_laboral':
        sectionContent = this._buildLaborPeriod(formData);
        break;
      case 'fatos':
        sectionContent = this._buildFacts(formData);
        break;
      case 'fundamentos_juridicos':
        sectionContent = this._buildLegalFoundations(formData);
        break;
      case 'pedido':
      case 'pedido_contrario':
      case 'pedido_reforma':
        sectionContent = this._buildRequest(formData);
        break;
      case 'assinatura':
        sectionContent = this._buildSignature(formData);
        break;
      default:
        sectionContent = '';
    }

    return sectionContent;
  }

  /**
   * Build document header section
   * @private
   * @param {Object} formData - Form data
   * @returns {string} Header content
   */
  _buildHeader(formData) {
    return `
PODER JUDICIÁRIO DA UNIÃO
TRIBUNAL SUPERIOR DO TRABALHO
VARA DO TRABALHO

${formData.documentTitle || 'PETIÇÃO INICIAL'}

Data: ${new Date().toLocaleDateString('pt-BR')}
`;
  }

  /**
   * Build parties section
   * @private
   * @param {Object} formData - Form data
   * @returns {string} Parties content
   */
  _buildParties(formData) {
    return `
I. DAS PARTES

Reclamante: ${formData.claimantName || '[REVISAR - Nome do reclamante]'}
CPF: ${formData.claimantCPF || '[REVISAR - CPF do reclamante]'}
Endereço: ${formData.claimantAddress || '[REVISAR - Endereço do reclamante]'}

Reclamado: ${formData.defendantName || '[REVISAR - Nome do reclamado]'}
CNPJ: ${formData.defendantCNPJ || '[REVISAR - CNPJ do reclamado]'}
Endereço: ${formData.defendantAddress || '[REVISAR - Endereço do reclamado]'}
`;
  }

  /**
   * Build labor period section
   * @private
   * @param {Object} formData - Form data
   * @returns {string} Labor period content
   */
  _buildLaborPeriod(formData) {
    return `
II. PERÍODO LABORAL

Data de Início: ${formData.startDate || '[REVISAR - Data de início]'}
Data de Término: ${formData.endDate || '[REVISAR - Data de término]'}
Cargo Desempenhado: ${formData.position || '[REVISAR - Cargo desempenhado]'}
Salário Base: ${formData.baseSalary || '[REVISAR - Salário base]'}
`;
  }

  /**
   * Build facts section
   * @private
   * @param {Object} formData - Form data
   * @returns {string} Facts content
   */
  _buildFacts(formData) {
    return `
III. DOS FATOS

${formData.claimDescription || '[REVISAR - Descrição dos fatos]'}
`;
  }

  /**
   * Build legal foundations section
   * @private
   * @param {Object} formData - Form data
   * @returns {string} Legal foundations content
   */
  _buildLegalFoundations(formData) {
    return `
IV. FUNDAMENTOS JURÍDICOS

${formData.legalArguments || '[REVISAR - Fundamentos jurídicos]'}
`;
  }

  /**
   * Build request section
   * @private
   * @param {Object} formData - Form data
   * @returns {string} Request content
   */
  _buildRequest(formData) {
    return `
V. PEDIDOS

${formData.specificRequests || '[REVISAR - Pedidos específicos]'}
`;
  }

  /**
   * Build signature section
   * @private
   * @param {Object} formData - Form data
   * @returns {string} Signature content
   */
  _buildSignature(formData) {
    return `
VI. ASSINATURA

Respeitosamente submetido,

_________________________________
${formData.signerName || '[REVISAR - Nome de quem assina]'}
${formData.signerRole || '[REVISAR - Cargo/Qualidade]'}
`;
  }

  /**
   * Place badges in document text to mark sections
   * @param {string} documentText - Document text content
   * @param {string} petitionType - Petition type
   * @returns {Object} Document with badges placed
   */
  placeBadges(documentText, petitionType) {
    const badges = [];
    let processedText = documentText;

    // Find and mark review points
    const reviewPoints = this.markReviewPoints(processedText);
    badges.push(...reviewPoints.badges);
    processedText = reviewPoints.text;

    return {
      text: processedText,
      badges: badges,
      badgeLocations: this.extractBadgeLocations(processedText)
    };
  }

  /**
   * Mark sections requiring review in document
   * @param {string} text - Document text
   * @returns {Object} Text with review marks and badge information
   */
  markReviewPoints(text) {
    const badges = [];
    let processedText = text;

    // Find placeholder patterns
    const placeholderPattern = /\[REVISAR\s*-\s*([^\]]+)\]/g;
    let match;

    while ((match = placeholderPattern.exec(text)) !== null) {
      badges.push({
        type: 'REVISAR',
        label: '[REVISAR]',
        content: match[1],
        position: match.index
      });
    }

    return {
      text: processedText,
      badges: badges
    };
  }

  /**
   * Extract badge locations from document text
   * @param {string} text - Document text
   * @returns {Array} Array of badge locations with metadata
   */
  extractBadgeLocations(text) {
    const locations = [];
    const badgePatterns = {
      REVISAR: /\[REVISAR\]/g,
      TRABIA: /\[TRABIA\]/g,
      CONTEXTO: /\[CONTEXTO\]/g
    };

    for (const [badgeType, pattern] of Object.entries(badgePatterns)) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        locations.push({
          type: badgeType,
          position: match.index,
          line: text.substring(0, match.index).split('\n').length
        });
      }
    }

    return locations;
  }

  /**
   * Get metadata for a badge type
   * @param {string} badgeType - Badge type (REVISAR, TRABIA, CONTEXTO)
   * @returns {Object} Badge metadata
   */
  getBadgeInfo(badgeType) {
    return this.badgeRegistry[badgeType] || null;
  }

  /**
   * Inject process context data into document
   * @param {Object} document - Document object
   * @param {Object} processContext - Process context data
   * @returns {Object} Document with injected context
   */
  injectProcessContext(document, processContext) {
    const enhancedDocument = { ...document };
    let content = enhancedDocument.content;

    // Fill party information
    content = this.fillPartyInfo(content, processContext);

    // Fill hearing information
    content = this.fillHearingInfo(content, processContext);

    // Fill legal arguments
    content = this.fillLegalArguments(content, processContext);

    enhancedDocument.content = content;
    enhancedDocument.metadata.badges.push({
      type: 'CONTEXTO',
      description: 'Process context injected'
    });

    return enhancedDocument;
  }

  /**
   * Auto-fill party information in document
   * @param {string} document - Document text
   * @param {Object} process - Process object
   * @returns {string} Document with filled party info
   */
  fillPartyInfo(document, process) {
    let result = document;

    if (process.claimant) {
      result = result.replace(/\[REVISAR - Nome do reclamante\]/g, process.claimant.name || '[REVISAR]');
      result = result.replace(/\[REVISAR - CPF do reclamante\]/g, process.claimant.cpf || '[REVISAR]');
      result = result.replace(/\[REVISAR - Endereço do reclamante\]/g, process.claimant.address || '[REVISAR]');
    }

    if (process.defendant) {
      result = result.replace(/\[REVISAR - Nome do reclamado\]/g, process.defendant.name || '[REVISAR]');
      result = result.replace(/\[REVISAR - CNPJ do reclamado\]/g, process.defendant.cnpj || '[REVISAR]');
      result = result.replace(/\[REVISAR - Endereço do reclamado\]/g, process.defendant.address || '[REVISAR]');
    }

    return result;
  }

  /**
   * Fill hearing dates and information in document
   * @param {string} document - Document text
   * @param {Object} process - Process object
   * @returns {string} Document with hearing info
   */
  fillHearingInfo(document, process) {
    let result = document;

    if (process.hearings && Array.isArray(process.hearings)) {
      const nextHearing = process.hearings.find(h => h.status === 'scheduled');
      if (nextHearing) {
        result = result.replace(
          /\[REVISAR - Data de audiência\]/g,
          `${nextHearing.date} às ${nextHearing.time || 'horário agendado'}`
        );
      }
    }

    return result;
  }

  /**
   * Fill legal arguments and precedents in document
   * @param {string} document - Document text
   * @param {Object} process - Process object
   * @returns {string} Document with legal arguments
   */
  fillLegalArguments(document, process) {
    let result = document;

    if (this.trabiIntegration && this.trabiIntegration.getPrecedents) {
      try {
        const precedents = this.trabiIntegration.getPrecedents(process.claimType);
        if (precedents && precedents.length > 0) {
          const precedentText = precedents
            .slice(0, 3)
            .map(p => `• ${p.citation || p.title}`)
            .join('\n');

          result = result.replace(
            /\[REVISAR - Fundamentos jurídicos\]/g,
            `[TRABIA]\nJurisprudência aplicável:\n${precedentText}`
          );
        }
      } catch (e) {
        // TRABIA integration optional
      }
    }

    return result;
  }

  /**
   * Load template for petition type
   * @param {string} petitionType - Petition type
   * @returns {Object} Template object or null if not found
   */
  loadTemplate(petitionType) {
    const normalized = this._normalizeType(petitionType);
    return this.templatesLibrary[normalized] || null;
  }

  /**
   * Get template structure for petition type
   * @param {string} petitionType - Petition type
   * @returns {Object} Template structure with sections and format
   */
  getTemplateStructure(petitionType) {
    const template = this.loadTemplate(petitionType);
    if (!template) return null;

    return {
      name: template.name,
      sections: template.sections,
      requiredFields: template.requiredFields,
      placeholders: template.placeholders
    };
  }

  /**
   * Validate document completeness
   * @param {Object} document - Document object
   * @returns {Object} Validation result with status and issues
   */
  validateTemplateCompleteness(document) {
    const template = this.loadTemplate(document.type);
    if (!template) {
      return { valid: false, issues: ['Template not found'] };
    }

    const issues = [];

    // Check for missing required fields
    const missingFields = template.requiredFields.filter(
      field => !document.formData[field] || document.formData[field].trim() === ''
    );

    if (missingFields.length > 0) {
      issues.push(`Missing required fields: ${missingFields.join(', ')}`);
    }

    // Check for review markers
    const reviewPattern = /\[REVISAR/g;
    const reviewCount = (document.content.match(reviewPattern) || []).length;
    if (reviewCount > 0) {
      issues.push(`${reviewCount} sections marked for review`);
    }

    return {
      valid: issues.length === 0,
      issues: issues,
      reviewCount: reviewCount
    };
  }

  /**
   * Get placeholder information for petition type
   * @param {string} petitionType - Petition type
   * @returns {Object} Placeholders and their descriptions
   */
  getTemplatePlaceholders(petitionType) {
    const template = this.loadTemplate(petitionType);
    if (!template) return {};

    return template.placeholders || {};
  }

  /**
   * Export document as HTML
   * @param {Object} document - Document object
   * @returns {string} HTML-formatted document
   */
  exportAsHTML(document) {
    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${document.template}</title>
    <style>
        body {
            font-family: 'Courier New', monospace;
            margin: 2cm;
            line-height: 1.5;
            color: #333;
        }
        .document {
            max-width: 850px;
            margin: 0 auto;
        }
        .review-marker {
            background-color: #fff3cd;
            color: #856404;
            padding: 2px 6px;
            border-radius: 3px;
            font-weight: bold;
        }
        .trabia-marker {
            background-color: #cfe2ff;
            color: #084298;
            padding: 2px 6px;
            border-radius: 3px;
            font-weight: bold;
        }
        .contexto-marker {
            background-color: #d1e7dd;
            color: #0a3622;
            padding: 2px 6px;
            border-radius: 3px;
            font-weight: bold;
        }
        section {
            margin: 1.5em 0;
        }
        h2 {
            border-bottom: 2px solid #333;
            padding-bottom: 0.5em;
        }
        .metadata {
            font-size: 0.9em;
            color: #666;
            margin-top: 2em;
            border-top: 1px solid #ddd;
            padding-top: 1em;
        }
    </style>
</head>
<body>
    <div class="document">
        <pre>${this._escapeHtml(document.content)}</pre>
        <div class="metadata">
            <p>Documento gerado em: ${document.timestamp}</p>
            <p>Tipo: ${document.template}</p>
            <p>Badges: ${document.metadata.badges.length}</p>
        </div>
    </div>
</body>
</html>
    `;
    return html;
  }

  /**
   * Export document as PDF-ready format
   * @param {Object} document - Document object
   * @returns {string} PDF-formatted content
   */
  exportAsPDF(document) {
    return `
%%PDF-1.4
% Document generated from DocumentGenerator
%
% Content:
${this._escapePDF(document.content)}
%%EOF
    `;
  }

  /**
   * Export document as Word-compatible format
   * @param {Object} document - Document object
   * @returns {string} DOCX-compatible XML content
   */
  exportAsDOCX(document) {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<document xmlns="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <body>
    <p>
      <pPr>
        <pStyle val="Normal"/>
      </pPr>
      <r>
        <rPr>
          <b/>
          <sz val="24"/>
        </rPr>
        <t>${this._escapeXml(document.template)}</t>
      </r>
    </p>
    <p>
      <r>
        <t>${this._escapeXml(document.content)}</t>
      </r>
    </p>
    <p>
      <r>
        <rPr>
          <i/>
          <sz val="18"/>
        </rPr>
        <t>Gerado em: ${document.timestamp}</t>
      </r>
    </p>
  </body>
</document>
    `;
    return xml;
  }

  /**
   * Export document as plain text
   * @param {Object} document - Document object
   * @returns {string} Plain text content
   */
  exportAsText(document) {
    return `
${document.template}
${'='.repeat(document.template.length)}

Tipo: ${document.type}
Data: ${document.timestamp}

CONTEÚDO
--------
${document.content}

METADADOS
---------
Badges: ${document.metadata.badges.map(b => b.type).join(', ')}
Campos faltantes: ${document.metadata.missingFields.length}
    `;
  }

  /**
   * Copy formatted document text to clipboard
   * @param {Object} document - Document object
   * @returns {Object} Result with status and message
   */
  copyToClipboard(document) {
    const text = this.exportAsText(document);

    if (typeof window !== 'undefined' && window.navigator && window.navigator.clipboard) {
      window.navigator.clipboard.writeText(text);
      return { success: true, message: 'Document copied to clipboard' };
    } else {
      // Fallback for Node.js or environments without clipboard API
      return { success: false, message: 'Clipboard API not available', content: text };
    }
  }

  /**
   * Validate document completeness and correctness
   * @param {Object} document - Document object
   * @param {string} petitionType - Petition type
   * @returns {Object} Validation result
   */
  validateDocument(document, petitionType) {
    const result = {
      valid: true,
      errors: [],
      warnings: [],
      info: []
    };

    // Check template completeness
    const completeness = this.validateTemplateCompleteness(document);
    if (!completeness.valid) {
      result.valid = false;
      result.errors.push(...completeness.issues);
    }

    // Check mandatory fields
    const template = this.loadTemplate(petitionType);
    if (template) {
      const missingMandatory = this.checkMandatoryFields(document.formData, template.requiredFields);
      if (missingMandatory.length > 0) {
        result.errors.push(`Mandatory fields missing: ${missingMandatory.join(', ')}`);
        result.valid = false;
      }
    }

    // Check legal content
    const legalValidation = this.validateLegalContent(document);
    if (!legalValidation.valid) {
      result.warnings.push(...legalValidation.issues);
    }

    return result;
  }

  /**
   * Check for mandatory fields in document
   * @param {Object} formData - Form data
   * @param {Array} requiredFields - Required field names
   * @returns {Array} List of missing fields
   */
  checkMandatoryFields(formData, requiredFields = []) {
    return requiredFields.filter(field => {
      const value = formData[field];
      return !value || (typeof value === 'string' && value.trim() === '');
    });
  }

  /**
   * Validate legal content of document
   * @param {Object} document - Document object
   * @returns {Object} Validation result
   */
  validateLegalContent(document) {
    const result = { valid: true, issues: [] };

    // Check for minimum content length
    if (document.content.length < 200) {
      result.issues.push('Document content too short (minimum 200 characters)');
    }

    // Check for required legal sections
    const requiredSections = ['PARTES', 'FATOS', 'FUNDAMENTOS'];
    const content = document.content.toUpperCase();

    for (const section of requiredSections) {
      if (!content.includes(section)) {
        result.issues.push(`Missing required section: ${section}`);
      }
    }

    // Check for excessive review markers
    const reviewCount = (document.content.match(/\[REVISAR/g) || []).length;
    if (reviewCount > 10) {
      result.issues.push(`Too many review markers (${reviewCount}). Consider completing more fields.`);
    }

    return {
      valid: result.issues.length === 0,
      issues: result.issues
    };
  }

  /**
   * Normalize petition type name
   * @private
   * @param {string} typeName - Input petition type name
   * @returns {string} Normalized petition type
   */
  _normalizeType(typeName) {
    if (!typeName) return 'RECLAMACAO_INICIAL';

    const normalized = typeName
      .toUpperCase()
      .replace(/Ã/g, 'A')
      .replace(/ç/g, 'C')
      .replace(/\s+/g, '_')
      .trim();

    const typeMap = {
      'RECLAMACAO_INICIAL': 'RECLAMACAO_INICIAL',
      'CONTRAURRAZAO': 'CONTRAURAZAO',
      'CONTRA_RAZAO': 'CONTRAURAZAO',
      'AGRAVO': 'AGRAVO',
      'RECURSO_ORDINARIO': 'RECURSO_ORDINARIO',
      'RECURSO': 'RECURSO_ORDINARIO',
      'EMBARGOS': 'EMBARGOS'
    };

    return typeMap[normalized] || 'RECLAMACAO_INICIAL';
  }

  /**
   * Escape HTML special characters
   * @private
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  _escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * Escape PDF special characters
   * @private
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  _escapePDF(text) {
    return text.replace(/[\\()]/g, '\\$&');
  }

  /**
   * Escape XML special characters
   * @private
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  _escapeXml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&apos;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * Get all cached documents
   * @returns {Array} Array of cached documents
   */
  getCachedDocuments() {
    return Array.from(this.documentCache.values());
  }

  /**
   * Clear document cache
   * @returns {Object} Result with cleared count
   */
  clearCache() {
    const count = this.documentCache.size;
    this.documentCache.clear();
    return { success: true, clearedCount: count };
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DocumentGenerator;
}
