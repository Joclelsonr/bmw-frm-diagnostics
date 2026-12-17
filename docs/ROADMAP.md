# Roteiro do BMW FRM Diagnostics

Base de 16/12/2026. Consultar o [contexto do projeto](PROJECT_CONTEXT.md) e as [regras de trabalho](../AGENTS.md). Cada nova etapa exige aprovação. A ordem abaixo é uma proposta, sem autorização para execução.

## Marcos e evidências disponíveis

| Marco | Estado | Evidência e limite |
|---|---|---|
| Ambiente Docker e dependências | Etapa 1.1 concluída em 17/12/2026 | Ambiente validado manualmente pelo desenvolvedor e leitura dos arquivos confirmada pelo Codex no Windows. |
| Verificação de tipos | Aprovada | `pnpm exec tsc -b` terminou com código 0. Não cobre build do Vite nem execução em navegador. |
| Conexão, simulador, ELM327 e fila | Implementados | Inspeção do código confirmou os dois adaptadores e o modo inicial simulado. Teste funcional pendente. |
| Parsers e serviços OBD-II | Implementados | Seis parsers, seis parâmetros cadastrados, VIN, falhas e descoberta de PIDs. Resultados ainda sem validação real registrada. |
| Dashboard e monitoramento | Implementados | Seis telas integradas, navegação responsiva e histórico gráfico. Validação visual e comportamental pendente. |
| Descoberta Bluetooth | Relatada em hardware real pelo proprietário | Notebook identificou OBDII e serviços GATT. Não comprova tráfego com o veículo. |
| Comunicação completa e FRM3 | Em aberto | Sem comprovação de resposta do veículo ou acesso específico ao módulo. |
| Investigação de consumo parasita | Em aberto | Histórico registrado. Causa e corrente de repouso não confirmadas. |

## Etapas do projeto

### 1. Consolidar o ambiente e revisar a segurança

#### 1.1 — Consolidação do ambiente Docker e do fluxo de desenvolvimento

**Concluída em 17/12/2026.** O desenvolvedor confirmou as validações manuais do [ambiente consolidado](PROJECT_CONTEXT.md#ambiente-consolidado-em-17122026). O Codex confirmou a leitura dos sete arquivos solicitados pelo PowerShell no Windows, incluindo instruções, contexto, roteiro, manifesto e configurações do Compose e do Dev Container.

O fluxo em duas janelas do VS Code mantém a edição no Windows e a execução da aplicação no Dev Container. As restrições de namespaces e de acesso à API do Docker Engine foram aceitas. O fechamento desta etapa cobre o ambiente. Os testes funcionais permanecem pendentes.

**Evidências anteriores de 16/12/2026**

- ENV-01 e ENV-02 — Git 2.39.5 instalado sem pacotes recomendados e incluído no Dockerfile. Repositório existente confirmado por git status --short. Nome físico docker/Dockerfile alinhado ao Compose por renomeação intermediária. Alterações preexistentes preservadas.
- ENV-03 — Extensão openai.chatgpt declarada junto às anteriores. Pacotes de sistema preservados. Inspeção do erro de namespace do bwrap encontrou dois filtros seccomp ativos no processo inspecionado e limite de namespaces de usuário positivo. Causa exata em aberto. Nenhuma política de segurança alterada.
- ENV-05 — packageManager fixado em pnpm@12.29.0. O pnpm acrescentou ao lockfile o documento inicial de resolução do gerenciador. O conteúdo anterior foi conferido por SHA-256 e permanece idêntico. Store em /app/node_modules/.pnpm-store, volume e --frozen-lockfile preservados.
- Validação local — Node.js v22.23.5, pnpm 12.29.0, pnpm exec tsc -b e pnpm lint com saída 0. Oxlint informou dois avisos react(set-state-in-effect) em useVehicleDiagnostics.ts:57 e useLiveSensors.ts:62. Sem alterações em src/.
- Naquela validação não houve reinício nem teste com veículo.

#### 1.2 — Revisão de segurança do perfil GATT e dos caminhos de envio

**Próxima etapa.** Não iniciada. Aguarda autorização explícita para implementação.

- Revisar a divergência entre o perfil GATT informado e os campos de envio e recebimento no código. Conferir o mapeamento no adaptador sem transmitir comandos.
- Revisar os caminhos de envio, inclusive o terminal, a fila e o monitoramento. Distinguir limpeza local de resultados de qualquer ação no veículo.

**Critério de conclusão.** Documentar a correspondência entre características BLE e operações e demonstrar em simulação que o modo inicial permanece isolado do hardware. Registrar pendências que impeçam testes reais. Qualquer correção exige escopo aprovado.

### 2. Validar parsers, fila e serviços em simulação

- Definir casos reproduzíveis com dados sintéticos para quadros completos, incompletos, inválidos e respostas de múltiplas centrais.
- Cobrir os seis parâmetros, VIN, DTCs e PIDs suportados. Exercitar ordem da fila, tempo limite, desconexão e recuperação de erros.
- Avaliar testes automatizados. Os componentes manuais existentes não têm execução automatizada identificada. Solicitar autorização antes de instalar dependências.

**Critério de conclusão.** Registrar entradas, resultados esperados e observados, incluindo erros. Confirmar execução sem Bluetooth ou veículo e validar os tipos.

### 3. Validar a interface responsiva em modo simulado

Verificar as seis telas em larguras de desktop e celular. Exercitar estados vazio, carregando e erro, histórico de sensores, troca de tela e início e parada do monitoramento. Verificar se telas ocultas mantêm efeitos indesejados.

**Critério de conclusão.** Confirmar navegação, legibilidade e ausência de leituras duplicadas ou operações concorrentes indevidas. Registrar resultados de lint, tipos e build separadamente.

### 4. Avaliar a viabilidade de comunicação real

Tratar a validação física como etapa separada do desenvolvimento, sujeita a autorização específica. Antes dela, revisar o perfil GATT, as limitações do ELM327 e a documentação dos protocolos e operações somente leitura. Não executar comandos automotivos durante o desenvolvimento.

**Critério de conclusão.** Registrar separadamente descoberta GATT, comunicação com o adaptador e resposta atribuível ao veículo. Se a evidência for insuficiente, manter o elo correspondente como não validado e documentar o bloqueio.

### 5. Investigar o suporte BMW e FRM3

Consultar documentação técnica aplicável à X1 E84 18i 2010/2011. Avaliar a compatibilidade do hardware disponível antes de propor uma camada BMW. Não inferir endereços, protocolos ou comandos a partir da listagem genérica de ECUs.

**Critério de conclusão.** Documentar fontes, limitações e decisão de viabilidade. Registrar acesso ao FRM3 como confirmado somente mediante evidência específica do módulo em ensaio autorizado. Não incluir gravação, reset, codificação, programação ou apagamento automático de falhas.

### 6. Investigar a descarga da bateria

Esta investigação pode ser priorizada separadamente, mesmo sem acesso ao FRM3. Distinguir histórico de descarga, tensão OBD-II e medição independente de corrente em repouso. Registrar se havia adaptador conectado ou sessão ativa, pois a comunicação pode impedir o repouso.

**Critério de conclusão.** Documentar condições, instrumento, unidade, duração, evidência de repouso e limitações das medições. Se faltarem dados, manter a causa em aberto. Não atribuir o consumo ao FRM3 apenas pela ocorrência de falhas após descargas.

## Pontos de manutenção para avaliação futura

- Revisar o nome `vite-scaffold`, a versão `0.0.0`, o README do template.
- Avaliar a compatibilidade de `@types/node` 26 com Node.js 22 e tornar `strict: true` explícito para documentar a intenção.
- Acompanhar as responsabilidades de `useVehicleDiagnostics`, `useObdController`, `ObdDiagnosticsService` e `Elm327Terminal`. O tamanho por si só não justifica refatoração.
- Conferir referências ao layout antigo, constantes globais, recursos do Vite e trecho comentado em `App.tsx` antes de propor qualquer limpeza. Preservar funcionalidades.

### Possível migração para Tailwind CSS

Opção futura, sem decisão de adoção. Manter o CSS atual. Se houver aprovação, avaliar custo de migração, manutenção e impacto visual em um componente isolado. Comparar estados e larguras de tela com o layout atual antes de ampliar o escopo. Instalação de dependências e refatoração abrangente exigem autorização.

## Registro de validações futuras

Para cada validação, anotar data, versão do projeto, ambiente, modalidade (inspeção, simulação ou hardware real), pré-condições, resultado esperado, resultado observado, evidência e limitações. Registrar falhas e itens não testados. Atualizar o contexto somente com conclusões sustentadas pelas evidências e aguardar aprovação antes de iniciar outra etapa.
