# Changelog

## Preço da nota nas divergências

- O CSV usa o valor unitário da NF-e quando o preço de venda está ausente e indica a origem do valor.

## Exportação de divergências, progresso por nota e nova leitura

- CSV de faltas e sobras com preço de venda, totais e saldo em reais.
- Barra de progresso por nota com base nas quantidades atendidas.
- Botão Ler novamente para descartar o item aberto e retornar à câmera.

## 2026-12-11 — Seção de arquivos recolhível

- A seção de importação pode ser recolhida e mantém a preferência entre sessões. Os totais de notas e preços ficam visíveis.

## 2026-12-11 — Abertura da câmera

- Restaurada a solicitação simples da câmera traseira. O app mostra o estado da permissão e oferece início manual do vídeo após autorização.

## 2026-12-11 — Leitura e contagem rápida

- Barra fixa com último item, quantidade e preço de venda.
- Atalhos de quantidade com confirmação e teclado sob demanda.
- Guia da câmera, resolução preferida, foco contínuo e lanterna conforme suporte. Alternativa de leitura por foto offline.

## 2026-12-11 — Consulta por código do produto

- Itens sem EAN comercial podem ser consultados por `cProd`, preservando as quantidades e o histórico do lote.

## 2026-12-11 — Tarefa 002

- Contagem acumulativa com campo vazio por consulta, alerta de excedente e retorno ao leitor.
- Salvamento imediato do lote, incluindo XMLs importados, backup e restauração. As quantidades da versão anterior são recuperadas.
- Histórico com data, horário, correções e desfazimento. A confirmação dupla gera um único lançamento.
- Lista de saldos faltantes com acesso à conferência e relatório separado de excedentes.
- Atualização do cache offline para incluir o JavaScript da conferência.

## 2026-12-11 — Tarefa 001

- Preparação do protótipo PWA para publicação estática no GitHub Pages.
- Leitor ZXing local com instalação conjunta dos recursos offline. Ícone configurado para a Tela de Início do iPhone.
- Seleção dos formatos de leitura, com ITF limitado a 14 dígitos, e tratamento do encerramento da câmera durante a abertura.
- Validação de linhas de preço com vírgula decimal e atualização do produto aberto após importar notas.
- Documentação de operação, regras de exclusão de dados comerciais e roteiro de homologação.
