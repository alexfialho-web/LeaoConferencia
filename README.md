# LeaoConferencia

PWA de conferência de mercadorias por NF-e para iPhone. Os arquivos e as contagens são processados e salvos no dispositivo.

## Instalação

Abra o [LeaoConferencia](https://alexfialho-web.github.io/LeaoConferencia/) no Safari. No menu de compartilhamento, selecione **Adicionar à Tela de Início**. Abra o aplicativo instalado com internet para carregar os recursos offline e autorize o acesso à câmera.

## Conferência

1. Importe o arquivo de preços com uma linha por produto, como `96385074;5,99`.
2. Selecione os XMLs de NF-e do lote. Notas com a mesma chave são identificadas como duplicadas. A consolidação usa o EAN e a unidade comerciais.
3. Consulte pela câmera, digite o EAN ou abra o produto pela lista. Informe a quantidade que você tem em mãos e confirme. Cada contagem é somada ao acumulado e salva imediatamente.
4. Confira o esperado, o acumulado e o saldo. A quantidade excedente aparece ao digitar e ao confirmar. Uma nova contagem pode ser feita mesmo com saldo zero.
5. Use **Faltantes** para consultar e exportar os saldos em aberto. Use **Excedentes** para consultar e exportar o que passou da quantidade esperada.
6. Abra **Ver contagens** para corrigir uma entrada. **Desfazer última contagem** retira o último lançamento ativo do acumulado e mantém o registro no histórico.

A câmera fica aberta entre contagens. Para ler novamente a mesma etiqueta, retire-a do enquadramento por cerca de um segundo e apresente-a outra vez. Também é possível consultar pela lista ou digitar o código.

O aplicativo usa `cEAN`, `qCom` e `uCom`. Unidades diferentes ficam em linhas separadas. Itens sem EAN comercial podem ser conferidos pela lista. A situação fiscal da nota fica fora do escopo.

Toque em **1. Carregar arquivos** para recolher ou expandir a seção. A preferência é lembrada neste dispositivo, inclusive offline.

Em **Resultado da conferência**, cada nota mostra a média do percentual atendido das suas linhas. Produtos compartilhados entre notas usam o percentual do saldo consolidado. Excedentes aparecem no relatório próprio.

## Backup e atualização

Use **Exportar backup** para salvar o lote, a tabela de preços, os XMLs armazenados, as contagens e seu histórico. **Restaurar backup** substitui o lote do dispositivo após confirmação. Guarde o backup antes de trocar de aparelho, limpar o navegador ou iniciar um lote novo. O botão **Exportar lista CSV** usa o filtro selecionado. **Exportar faltas e sobras** reúne todas as divergências, com os valores a preço de venda e o saldo final em reais (sobras menos faltas). O relatório usa o preço de venda disponível. Na falta dele, usa o valor unitário da NF-e. Quando várias linhas do mesmo produto e unidade têm preço na nota, usa a média ponderada pelas quantidades dessas linhas. O CSV indica a origem do preço. As linhas sem valor em nenhuma fonte ficam fora dos totais. Para recuperar preços de notas antigas sem XML armazenado, reimporte o arquivo.

As quantidades das versões anteriores são mantidas no acumulado. Contagens antigas sem histórico individual ficam como saldo inicial. Reimporte os XMLs antigos, se disponíveis, para completar a cópia do documento sem duplicar as quantidades.

O armazenamento local tem limite por navegador. Se o lote ultrapassar esse limite, a operação é recusada e o último estado salvo fica disponível para backup. O armazenamento pode ser independente entre o Safari e a Tela de Início.

## Desenvolvimento

Sirva a pasta por HTTP em localhost ou HTTPS. O ZXing está em `vendor/` com suas licenças. Mantenha XMLs reais, arquivos de preços, relatórios, planilhas e backups fora da árvore publicada. Use dados sintéticos nos testes. Consulte [PENDENCIAS.md](PENDENCIAS.md) para a homologação.

### Itens com SEM GTIN

Quando o EAN comercial estiver ausente ou inválido, consulte pelo código do produto informado no campo `cProd` da NF-e. Se o código de barras impresso tiver o mesmo valor, a leitura pela câmera também encontra o item. Para notas antigas cujo XML não foi armazenado, reimporte o arquivo para recuperar o código e manter as contagens.

### Câmera e contagem rápida

Centralize um código no quadro da câmera. O app prioriza a câmera traseira. Se a permissão for concedida e a imagem continuar parada, toque em **Iniciar vídeo**. A lanterna aparece quando o navegador disponibiliza o controle. Se a leitura ao vivo estiver difícil, use **Ler foto** para selecionar uma imagem nítida da etiqueta.

Se a câmera ler o item errado, toque em **Ler novamente** para descartar a leitura e apontar para a etiqueta correta.

As teclas **+1**, **+5** e **+10** preenchem a quantidade em mãos. Toque em **Confirmar quantidade** para salvar. A barra superior mostra a última contagem ativa e o preço de venda. Lançamentos novos guardam o preço disponível no momento da confirmação.
