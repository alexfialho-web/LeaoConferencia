# Pendências de homologação

## iPhone físico

- Registrar modelo e versão do iOS. Abrir pelo Safari, instalar na Tela de Início e confirmar ícone, abertura e permissão da câmera nos dois modos.
- Ler etiquetas físicas EAN-8, EAN-13 e GTIN-14 impresso em ITF-14, com a câmera traseira. Repetir após fechar e reabrir a câmera.
- Selecionar dois XMLs pelo app Arquivos, repetir a importação para verificar duplicidade e importar `PRECOS.TXT` com vírgula decimal.
- Conferir um item exato, um parcial, um excedente e um ausente. Encerrar e exportar o CSV pelo Safari e pelo aplicativo instalado.
- Após o primeiro carregamento online em cada modo, ativar modo avião, fechar e reabrir o aplicativo, consultar e escanear um produto, confirmar quantidade e verificar os dados após outra reabertura.

O armazenamento é local a cada contexto de navegação. Limpeza ou remoção dos dados do site pode apagar o lote. A associação entre códigos comerciais de embalagens diferentes depende do EAN e da unidade informados nas notas.

## Validação automatizada em 11/12/2026

- HTTPS verificado no GitHub Pages. O aplicativo estático dispensa compilação. A sintaxe do JavaScript foi verificada com Node.js.
- Edge e WebKit do Playwright com perfil de iPhone passaram nos testes de seleção conjunta de dois XMLs sintéticos, duplicidade, preço com vírgula decimal, consolidação, contagem acumulada, exportação da lista de ausentes e recarga offline com o lote preservado.
- Edge reconheceu EAN-8, EAN-13 e ITF-14 a partir de vídeo sintético. A instância WebKit no Windows não expôs a interface de câmera. A captura e a instalação permanecem pendentes no iPhone físico.
