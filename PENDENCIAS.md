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

## Tarefa 002 — Conferência acumulativa

- Edge e WebKit com perfil de iPhone passaram no roteiro sintético de 20 unidades. A primeira contagem de 10 foi recuperada após reabrir. As contagens de 6 e 4 zeraram o saldo offline. Mais 2 unidades geraram alerta e apareceram em Excedentes. Desfazer retornou o total a 20.
- Também foram verificados confirmação dupla, correção individual, retenção do XML, exportação e restauração de backup, rejeição de backup inválido e carregamento de quantidades salvas na versão anterior.
- No iPhone físico, repetir esse roteiro pelo atalho instalado. Confirmar leituras consecutivas com a câmera, inclusive da mesma etiqueta, e exportar e restaurar um backup pelo app Arquivos. Testar a atualização com um lote salvo pela versão anterior e a reabertura em modo avião.
- Medir o volume de XMLs que cabe no armazenamento local do aparelho com um lote representativo.

- Confirmar no iPhone a leitura da etiqueta de um item com `SEM GTIN` quando o valor impresso coincide com `cProd`. A consulta digitada, a reimportação sem duplicar e a preservação do acumulado offline passaram em Edge e WebKit com dados sintéticos.

## Câmera e contagem rápida

- Edge e WebKit passaram na leitura de imagens sintéticas EAN-8, EAN-13 e ITF-14 offline, nos atalhos, no desfazimento e na persistência da barra superior. O Edge leu vídeo sintético sem preencher ou confirmar a quantidade automaticamente.
- No iPhone 16, testar pelo Safari e pelo atalho instalado com etiquetas pequenas, curvas, reflexivas e em baixa luz. Registrar distância, tempo de leitura e disponibilidade de foco e lanterna, além da leitura por foto pelo seletor do iOS.

- Revalidar a abertura da câmera no iPhone 16 após autorização. No Edge, simulei bloqueio da reprodução automática e confirmei que **Iniciar vídeo** recupera a prévia e a leitura.
