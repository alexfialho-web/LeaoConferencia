# LeaoConferencia

PWA de conferência de mercadorias por NF-e para iPhone. O aplicativo processa os arquivos no próprio dispositivo e salva o lote no armazenamento local do navegador.

## Instalação

Abra o [LeaoConferencia](https://alexfialho-web.github.io/LeaoConferencia/) no Safari do iPhone. No menu de compartilhamento, selecione **Adicionar à Tela de Início**. Abra o aplicativo instalado com internet para carregar os recursos offline e autorize o uso da câmera.

## Conferência

1. Importe o arquivo de preços com uma linha por produto no formato `EAN;PV`, como `00000000;5,99`.
2. Selecione todos os XMLs de NF-e do lote no seletor. A chave identifica notas duplicadas. A consolidação usa o EAN comercial e a unidade comercial do XML.
3. Consulte o código pela câmera ou digite-o. Informe o total localizado ou some uma quantidade à contagem anterior.
4. Encerre o lote e exporte o filtro **Não localizados / não conferidos** em CSV. Use **Todas as pendências** para incluir divergências parciais e excedentes.
5. Guarde a exportação antes de iniciar outro lote ou limpar os dados do navegador.

A conferência usa `cEAN`, `qCom` e `uCom`. Unidades diferentes ficam em linhas separadas. Itens sem EAN comercial podem ser conferidos pela lista. A situação fiscal da nota fica fora do escopo.

## Desenvolvimento

Sirva a pasta por HTTP em localhost para testar o service worker ou por HTTPS para abrir a câmera em outro dispositivo. O ZXing está em `vendor/` com as licenças correspondentes.

Mantenha XMLs reais, arquivos de preços, relatórios, planilhas, backups e quaisquer dados comerciais fora da árvore publicada. Use dados sintéticos nos testes e revise os arquivos rastreados antes de publicar. Consulte [PENDENCIAS.md](PENDENCIAS.md) para o roteiro de homologação.
