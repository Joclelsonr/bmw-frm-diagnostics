# BMW FRM Diagnostics

Referência inicial de 16/12/2026. Este documento reúne o histórico fornecido pelo proprietário e os resultados da inspeção do projeto. Consulte as [instruções](../AGENTS.md) e o [roteiro de validação](ROADMAP.md) antes de continuar.

## Objetivo e histórico

A aplicação tem como alvo inicial uma BMW X1 E84 18i, ano 2010/2011. Os objetivos são investigar falhas do módulo FRM3 e episódios de descarga da bateria, incluindo a hipótese de consumo elétrico parasita.

Segundo o proprietário, após descargas profundas o FRM3 apresenta falhas e os vidros elétricos, a iluminação e os indicadores de direção deixam de funcionar. O módulo já foi recuperado por programação externa da placa. A bateria foi substituída e os testes anteriores indicaram funcionamento normal do alternador.

A sequência de eventos não determina a causa da descarga. Não há confirmação de que o FRM3 seja a origem do consumo. A tensão informada por uma central via OBD-II não mede diretamente a corrente de repouso. Uma sessão de diagnóstico pode manter módulos ativos e interferir na investigação.

## Equipamentos e evidências

- Adaptador ELM327 Bluetooth Low Energy 4.0, anunciado como `OBDII`.
- Notebook Windows 11 com Docker Desktop. O proprietário já identificou o adaptador e descobriu os serviços GATT pelo Web Bluetooth no navegador do notebook.
- iPhone disponível. Compatibilidade com a aplicação ainda sem validação registrada.
- Multímetro digital Worker 100706 disponível. Não há medição de corrente de repouso documentada nesta análise.

### Perfil GATT informado pelo proprietário

| Função vista pela aplicação | UUID |
|---|---|
| Serviço | `0000fff0-0000-1000-8000-00805f9b34fb` |
| Recebimento por Notify | `0000fff1-0000-1000-8000-00805f9b34fb` |
| Envio por Write | `0000fff2-0000-1000-8000-00805f9b34fb` |

**Divergência pendente.** Na inspeção inicial, [bluetooth-profiles.ts](../src/features/connection/constants/bluetooth-profiles.ts) definia tanto `txCharacteristicUUID` quanto `rxCharacteristicUUID` com o UUID de final curto `fff1`. O perfil informado distingue `fff1` e `fff2`. Conferir o uso de cada campo no adaptador e as propriedades GATT antes de qualquer ensaio real. A configuração permanece inalterada.

A descoberta GATT é a única evidência de hardware relatada para esta integração. Ainda faltam confirmação da troca completa com o ELM327, respostas do veículo e identificação do FRM3. Não presumir capacidade de acesso, codificação ou recuperação do FRM3 pelo adaptador.

## Ambiente e tecnologias

### Ambiente consolidado em 17/12/2026

O Codex trabalha pela extensão do VS Code no Windows 11. O desenvolvedor abre uma segunda janela conectada ao Dev Container em `/app`. As duas janelas compartilham os arquivos. O Git está disponível nos dois ambientes.

- Docker Desktop com WSL 2, imagem base `node:22-bookworm-slim` e nome padronizado `docker/Dockerfile`.
- Node.js 22 e pnpm 12.29.0 exclusivamente no Docker. A aplicação usa a porta 5173.
- Extensões do VS Code configuradas no Dev Container e `shutdownAction` definido como `none`.
- Perfil Seccomp padrão do Docker restaurado, sem capabilities adicionais e sem modo privilegiado.

O Codex lê, analisa, implementa, refatora, revisa e documenta no Windows. O desenvolvedor executa os comandos Docker e realiza instalações, compilação, lint, testes e execução da aplicação no Dev Container. O Codex fornece os comandos de validação manual e aguarda os resultados dos testes antes de validar qualquer implementação.

**Limitações aceitas.** O sandbox do Codex no Dev Container apresenta incompatibilidade com a criação de namespaces. No Windows, o Codex não tem acesso autorizado à API do Docker Engine. O fluxo em duas janelas permite trabalhar com essas limitações. Não contorná-las, usar perfis Seccomp experimentais ou retomar investigações de infraestrutura sem autorização explícita.

### Histórico técnico

Versões observadas no container em 16/12/2026, sujeitas a atualização.

| Área | Configuração observada |
|---|---|
| Execução | Docker, Debian 12 Bookworm, diretório `/app`, Node.js 22.23.5 e pnpm 12.29.0 |
| Interface | React e React DOM 19.3.1, Lucide React 1.91.0, CSS próprio |
| Ferramentas | TypeScript 7.0.2, Vite 8.4.3, plugin React 6.3.1 e Oxlint 1.97.0 |
| Bluetooth | Web Bluetooth, `@types/web-bluetooth` e declarações locais em `src/types` |
| Desenvolvimento | Porta 5173 fixa, escuta em 0.0.0.0, polling de 1 segundo e volume próprio para `node_modules` |

O [tsconfig raiz](../tsconfig.json) referencia a aplicação (`src`, ES2023, DOM, ESNext, bundler e JSX React) e o ambiente Node (`vite.config.ts`, NodeNext). Ambos usam `noEmit`, `skipLibCheck` e verificações de variáveis e parâmetros não utilizados. O compilador instalado ativa `strict` por padrão. O cache incremental fica em `node_modules/.tmp`.

No container, `pnpm exec tsc -b` valida os tipos. Os scripts disponíveis são `pnpm dev`, `pnpm lint`, `pnpm build` e `pnpm preview`. O build executa a validação de tipos antes do Vite.

## Arquitetura e funcionalidades encontradas no código

A aplicação organiza o código por funcionalidade em `src/features`. Em `main.tsx`, o React monta `App` dentro de `StrictMode` e `ObdConnectionProvider`. O componente `App` renderiza `DashboardPage`.

### Conexão — connection

- `useObdController` inicia em `mock` e seleciona `MockObdAdapter` ou `WebBluetoothAdapter`. Há respostas simuladas e um perfil BLE.
- `ObdConnectionProvider` e `useObdConnection` compartilham o estado da conexão.
- `Elm327Service` concentra a comunicação com o adaptador e `ObdCommandQueue` organiza a fila de comandos.

### Diagnóstico — diagnostics

- `ObdDiagnosticsService` concentra leituras individuais e agrupadas de parâmetros, VIN, códigos de falha (DTCs) e descoberta de parâmetros suportados (PIDs).
- Parsers separados interpretam CAN, ISO-TP, VIN, DTCs, PIDs e mapas de PIDs suportados.
- `useVehicleDiagnostics` coordena operações, resultados, horários e erros. `useLiveSensors` gerencia o monitoramento contínuo.
- Os seis parâmetros cadastrados são rotação, velocidade, temperatura do motor, temperatura do ar de admissão, posição da borboleta e tensão da central. O suporte do veículo a cada parâmetro permanece em aberto.

### Interface — dashboard

A interface tem navegação lateral e móvel, cartões de conexão e identificação, resumo, ações de leitura, tratamento de erros e histórico gráfico. As seis telas são visão geral, sensores, monitoramento, falhas, módulos eletrônicos e terminal ELM327. A navegação por estado local mantém as telas montadas com `hidden`. A página compartilha o estado de ocupação entre monitoramento e ações de diagnóstico.

A lista genérica de centrais não confirma acesso ao FRM3. Não foram identificados serviço, parser, catálogo de falhas ou tela especializados nesse módulo.

## Limites da validação

A inspeção confirmou a presença do código e a verificação de tipos passou. Existem componentes manuais de teste para fila, parsers e diagnósticos, fora da composição principal do painel. Não há execução documentada desses componentes nesta análise, nem suíte automatizada identificada. O [roteiro](ROADMAP.md) separa essas evidências dos ensaios futuros.
