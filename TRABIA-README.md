# 🤖 TrabIA - Assistente Jurídico com Chatbot

## O que é TrabIA?

**TrabIA** é um assistente jurídico especializado em Direito Trabalhista integrado ao MVP do Gerador de Peças Processuais. Ele ajuda advogados a tirar dúvidas sobre:

- 📋 Rescisão indevida e direitos trabalhistas
- 💼 Horas extras e não pagamento
- ⚠️ Danos morais e assédio
- ⚖️ Interpretação de artigos CLT
- 📊 Procedimentos processuais
- 🔍 Jurisprudência TST relevante

## Como Funciona?

### Versão Original (index.html)
- ✅ Gerador de peças processuais (formulário + preview)
- ✅ Validações em tempo real
- ✅ Geração automática de petições

### Nova Versão (index-com-trabia.html)
- ✅ Tudo da versão anterior
- ✅ **+ Chatbot TrabIA à direita**
- ✅ **+ Suporte a IA gratuita (Google Gemini)**
- ✅ **+ Modo demo (sem API key)**

## 🚀 Como Usar

### OPÇÃO 1: Sem API Key (Modo Demo)

1. Abra o arquivo: `mvp-demo/index-com-trabia.html`
   - Duplo-clique para abrir no navegador

2. Use normalmente:
   - Preencha os dados do formulário
   - Clique em "Gerar Peça Automaticamente"
   - Visualize a petição

3. Use o TrabIA (painel direito):
   - **Deixe o campo de API Key vazio**
   - Digite sua dúvida no chat
   - O TrabIA responde com base em palavras-chave

### Exemplo de Perguntas (Modo Demo):
```
- "O que é rescisão indevida?"
- "Quais são os artigos da CLT sobre férias?"
- "Como calculo horas extras?"
- "O que é danos morais no trabalho?"
- "Qual é a Súmula 150 do TST?"
```

### OPÇÃO 2: Com Google Gemini API (Recomendado)

#### Passo 1: Gerar Chave Gratuita do Google Gemini

1. Acesse: https://ai.google.dev/
2. Clique em "Get API Key"
3. Faça login com sua conta Google
4. Clique em "Create API Key"
5. Copie a chave (parecerá com: `AIzaS...`)

**Limite gratuito:** 50 requisições/dia (suficiente para usar!)

#### Passo 2: Adicionar Chave ao TrabIA

1. Abra: `mvp-demo/index-com-trabia.html`
2. No painel TrabIA (à direita), copie a chave no campo:
   ```
   🔑 Chave do Google Gemini (opcional)
   [Cole aqui sua chave AIzaS...]
   ```
3. Pronto! O TrabIA agora responde com IA real

#### Exemplo com IA Real:
```
Você: "Qual é a diferença entre rescisão por justa causa e indevida?"

TrabIA (com IA): "A rescisão por justa causa (Art. 482 CLT) requer 
comportamento faltoso grave do trabalhador, enquanto rescisão indevida 
ocorre sem motivo legítimo (Art. 165 CLT). Na indevida, o trabalhador 
tem direito a: aviso prévio, 13º proporcional, férias + 1/3, multa FGTS 
(40%) e possível indenização por danos morais (Súmula 212 TST)..."
```

## 📱 Interface do TrabIA

```
┌─────────────────────────────────────┐
│  🤖 TrabIA - Assistente Jurídico    │
├─────────────────────────────────────┤
│  👋 Olá! Sou TrabIA, seu            │
│  assistente jurídico...             │
│                                     │
│  💡 Faça perguntas sobre:           │
│  • Rescisão e direitos              │
│  • Interpretação CLT                │
│  • Procedimentos processuais        │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Sua dúvida aqui...          │   │
│  └─────────────────────────────┘   │
│  [Enviar]                           │
└─────────────────────────────────────┘
```

## 🎯 Casos de Uso

### Cenário 1: Advogado Junior
- Preenche dados do cliente no formulário
- Gera automaticamente a petição
- Usa TrabIA para tirar dúvidas sobre pontos específicos
- Consulta jurisprudência rapidamente

### Cenário 2: Advogado Experiente
- Usa para verificar artigos CLT rapidamente
- Consulta Súmulas TST em tempo real
- Valida interpretações jurídicas
- Poupa tempo em pesquisa

### Cenário 3: Paralegal
- Preenche dados do caso
- Gera rascunho da petição
- Usa TrabIA para aprender sobre procedimentos
- Encaminha para revisão do advogado

## ⚙️ Configuração do Google Gemini API

### Obter Chave Gratuita (Passo a Passo)

**1. Visite o site:**
   https://ai.google.dev/

**2. Clique em "Get API Key"**
   (ou "API Keys" se já tiver conta)

**3. Selecione "Create API Key" > "Create new API key in Google Cloud Console"**

**4. Escolha seu projeto Google Cloud**
   (crie um novo se não tiver)

**5. Copie a chave gerada**
   Exemplo: `AIzaSyD-...`

**6. Cole no TrabIA:**
   Campo de entrada "🔑 Chave do Google Gemini"

### Limite de Uso (Free Tier)

- ✅ **50 requisições por dia** (100% gratuito)
- ✅ Sem cartão de crédito necessário
- ✅ Sem cobranças automáticas
- ⚠️ Se exceder: será bloqueado até o próximo dia

**Dica:** 50 requisições = ~1-2 horas de trabalho normal. Mais do que suficiente!

## 🔐 Segurança da Chave API

⚠️ **IMPORTANTE:**

- A chave é inserida **diretamente no navegador**
- Não é enviada para nenhum servidor Kiro
- Você tem controle total sobre a chave
- Se vaziar o campo, o modo demo é usado automaticamente
- Pode **desativar a chave** a qualquer momento no Google Cloud Console

**Recomendação:** Use em ambiente privado (seu computador)

## 💡 Dicas de Uso

### Como Fazer Boas Perguntas ao TrabIA

❌ Ruim:
```
"Me explica rescisão"
```

✅ Bom:
```
"Qual é a diferença entre rescisão por justa causa e indevida segundo a CLT? 
Que artigos cobrem isso?"
```

### Perguntas Recomendadas

1. **Artigos CLT:**
   - "Qual é o artigo XXX da CLT?"
   - "O que diz a Súmula 150 do TST?"

2. **Interpretação Jurídica:**
   - "Como se aplicam os direitos rescisórios neste caso?"
   - "Qual é a jurisprudência sobre danos morais?"

3. **Procedimentos:**
   - "Qual é o prazo para protocolar reclamação?"
   - "Qual é a competência do TRT neste caso?"

4. **Validação:**
   - "Esta fundamentação jurídica está correta?"
   - "Faltam artigos nesta petição?"

## 🐛 Resolvendo Problemas

### Erro: "Chave API inválida"
- ✅ Verifique se a chave começa com `AIzaS`
- ✅ Certifique-se de copiar toda a chave
- ✅ Regenere a chave no Google Cloud Console

### Erro: "Limite de requisições excedido"
- ✅ Aguarde até o próximo dia (UTC)
- ✅ Ou use a versão paga do Gemini
- ✅ Ou use modo demo (sem limite)

### Chat não responde
- ✅ Verifique conexão de internet
- ✅ Tente novamente em alguns segundos
- ✅ Recarregue a página (F5)

### Respostas muito genéricas
- ✅ Faça perguntas mais específicas
- ✅ Cite artigos ou casos concretos
- ✅ Adicione contexto à pergunta

## 📊 Comparação: Modo Demo vs IA Real

| Aspecto | Modo Demo | Google Gemini |
|---------|-----------|---------------|
| Configuração | ✅ Nenhuma | ✅ Chave gratuita |
| Custo | ✅ Gratuito | ✅ Gratuito (50/dia) |
| Qualidade | ⚠️ Básica | ✅ Excelente |
| Conhecimento | ⚠️ Pré-definido | ✅ Amplo |
| Customização | ✗ Não | ✅ Sim |
| Jurisprudência | ⚠️ Limitada | ✅ Atualizada |
| Recomendação | ✅ Para teste | ✅ Para produção |

## 🚀 Próximos Passos

### Versão 2.0
- [ ] Suporte a ChatGPT API (modo pago)
- [ ] Histórico de conversas
- [ ] Exportar chat para PDF
- [ ] Análise automática de petição

### Versão 3.0
- [ ] Integração com base de jurisprudência
- [ ] Sugestões automáticas de artigos
- [ ] Análise de risco de caso
- [ ] Recomendações de pedidos

## 📞 Suporte

### Dúvidas sobre TrabIA?
- Consulte este README
- Teste o modo demo primeiro
- Depois adicione a chave do Gemini

### Dúvidas sobre Google Gemini?
- Site: https://ai.google.dev/
- Docs: https://ai.google.dev/docs/guides

### Dúvidas sobre o MVP?
- Veja: README-ENTREGA.md
- Veja: RESUMO-ENTREGA.txt

## 📝 Exemplo Completo de Uso

```
=== CENÁRIO: Advogado recebendo caso de rescisão ===

1. ABRIR o index-com-trabia.html
   
2. PREENCHER dados do cliente:
   - Nome: João Pedro da Silva
   - CPF: 123.456.789-00
   - Empresa: Comercial Tech Ltda.
   - CNPJ: 12.345.678/0001-90
   - Período: 10/01/2019 a 25/08/2024
   - Fatos: Despedido verbalmente sem justificativa
   - Valor: R$ 60.000

3. CLICAR em "Gerar Peça Automaticamente"
   → Petição gerada com 7 seções

4. REVISAR a petição:
   - [REVISAR] - Marcar pontos críticos
   - Ajustar fundamentação jurídica

5. USAR TrabIA para tirar dúvidas:
   - "Qual Súmula do TST se aplica?"
   - "O cálculo do FGTS está correto?"
   - "Preciso incluir algum artigo?"

6. FINALIZAR:
   - Copiar ou exportar
   - Protocolar no tribunal

=== RESULTADO ===
✅ Petição gerada em ~15 minutos
✅ Dúvidas resolvidas via TrabIA
✅ Documento pronto para protocolo
✅ Supervisão humana mantida
```

## ✨ Destaques do TrabIA

🎯 **Eficiência**
- Respostas instantâneas
- Sem esperar por pesquisa manual
- Acelera decisões

📚 **Conhecimento**
- Especializado em Direito Trabalhista
- Conhece CLT, Constituição, Súmulas TST
- Atualizado com jurisprudência

⚖️ **Confiabilidade**
- Respostas baseadas em legislação
- Avisos sobre pontos críticos
- [REVISAR] em questões complexas

🔒 **Privacidade**
- Sem armazenamento de dados
- Chave controlada por você
- Sem rastreamento

---

**Versão 1.0** | Pronto para Uso | Dezembro 2026
