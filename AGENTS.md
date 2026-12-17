# Instruções do projeto

## Comunicação

- Responder sempre em português brasileiro.
- Explicar as decisões técnicas.
- Desenvolver funcionalidades por etapas.

## Fluxo de desenvolvimento

- O Codex usa a extensão do VS Code no Windows 11 para ler, analisar, implementar,
  refatorar, revisar e documentar diretamente nos arquivos do projeto.
- O desenvolvedor usa uma segunda janela do VS Code conectada ao Dev Container.
  As duas janelas compartilham os mesmos arquivos.
- Apenas o desenvolvedor executa comandos Docker. Ele instala dependências,
  compila, executa lint e testes e inicia a aplicação no Dev Container em `/app`.
- Manter Node.js e pnpm exclusivamente no Docker. Usar pnpm para gerenciar pacotes.

## Padrões de desenvolvimento

- Utilizar TypeScript com tipagem estrita.
- Evitar o uso de any.
- Priorizar Clean Code e SOLID.
- Criar componentes pequenos e reutilizáveis.
- Separar responsabilidades entre hooks, services,
  adapters, components e types.
- Preservar a arquitetura existente.

## Validação

- Após alterações de código, fornecer ao desenvolvedor os comandos de validação
  manual no Dev Container, incluindo `pnpm exec tsc -b`, `pnpm lint` e os testes
  aplicáveis. Aguardar os resultados e só considerar a implementação validada
  após receber e avaliar os resultados dos testes.
- Não instalar dependências sem autorização.
- Não remover funcionalidades existentes.
- Solicitar aprovação para alterações destrutivas.

## Limites de infraestrutura

- Aceitar a incompatibilidade do sandbox do Codex com a criação de namespaces
  no Dev Container e a falta de autorização do Codex no Windows para acessar
  a API do Docker Engine. Não contornar essas restrições.
- Não alterar configurações de segurança do Docker nem usar perfis Seccomp
  experimentais. Não retomar investigações de infraestrutura sem autorização explícita.

## Segurança automotiva

- O Codex nunca deve executar comandos em um veículo real.
- Priorizar operações de diagnóstico somente leitura.
- Durante o desenvolvimento, usar o simulador e não executar comandos automotivos.
- Não enviar comandos de gravação, reset, codificação ou programação de módulos.
  Não apagar códigos de falha automaticamente.
- Antes de qualquer uso de hardware real, validar comandos, protocolos e perfil
  Bluetooth. Não inventar endereços de ECUs, comandos ou protocolos BMW.
- Não presumir que o ELM327 acessa, codifica ou recupera o FRM3.
- Tensão OBD-II não mede diretamente consumo parasita. Uma sessão de
  diagnóstico pode impedir o repouso dos módulos.

## Continuidade do BMW FRM Diagnostics

- Antes de iniciar uma etapa, consultar [o contexto](docs/PROJECT_CONTEXT.md)
  e [o roteiro](docs/ROADMAP.md). O foco inicial é a BMW X1 E84 18i
  2010/2011, o FRM3 e a investigação de consumo elétrico parasita.
- Preservar a arquitetura por funcionalidades (Feature-Based), a separação
  dos parsers, o layout responsivo e o modo inicial simulado (mock).
- Não realizar refatorações abrangentes sem autorização. Uma eventual
  migração para Tailwind CSS depende de aprovação própria.
- Trabalhar em uma etapa por vez. Informar mudanças, validações e pendências
  em português brasileiro e aguardar aprovação antes da próxima etapa.
- Distinguir inspeção do código,
  teste simulado e teste real. Registrar no roteiro as evidências obtidas
  e atualizar o contexto quando houver mudanças confirmadas.
