# Painel BSN Bioxthica

Painel no navegador para a pulseira BSN Bioxthica: orientação 3D, gráficos dos sensores, calibração de nivelamento, teste de giro, filtros (Kalman, deriva, bias) e gravação em CSV. A página conecta direto na pulseira pelo Bluetooth do computador, **sem instalar nada**, e os dados não saem do computador.

**Abrir:** https://diegocolombodias.github.io/bsn-painel/

## Como usar

1. Abra o link no **Google Chrome** ou no **Microsoft Edge** (Windows, Linux, macOS ou Android). Firefox e Safari não têm Bluetooth para páginas.
2. Ligue a pulseira, clique em **Conectar…** e escolha **Pulseira BSN real (Bluetooth)**. Na janela do navegador, escolha a pulseira (por exemplo **BIOX8**).
   - Logo depois de conectar, a pulseira se calibra: deixe-a **parada e deitada** sobre a mesa até o LED branco parar de piscar e ficar verde (~30 s). O painel mostra a contagem.
3. **Gravar CSV** baixa um `.zip` com um CSV por fluxo, ao parar a gravação.
4. A calibração ("Nivelar aqui") fica guardada no navegador, separada por pulseira.

## Várias pulseiras

Para usar várias pulseiras ao mesmo tempo, abra https://diegocolombodias.github.io/bsn-painel/multi.html (ou o link **Várias BSNs** no topo do painel). Cada aba é o painel completo de uma pulseira; **+ Adicionar BSN** abre outra aba, e em cada uma você conecta por **Conectar…**. A aba **Todas** mostra um resumo de cada pulseira lado a lado (estado, bateria, ângulos, gráfico dos últimos 30 s), e **Gravar todas** inicia e para a gravação em todas de uma vez. Ao parar, cada pulseira baixa o próprio `.zip` (com o nome dela) e a página baixa também `bsn_todas_<data-hora>.zip`, com uma pasta por pulseira, `todas_alinhadas.csv` (roll, pitch e yaw de todas numa base de tempo comum de 50 Hz) e um `LEIAME.txt`. O Chrome pode pedir, uma vez, permissão para o site baixar vários arquivos.

O painel abre sempre no **modo rastreamento**, pensado para várias pulseiras: recebe só ângulos, acelerômetro e giroscópio, na taxa escolhida (26 Hz por padrão), o que reduz o tráfego Bluetooth. Para ver todos os fluxos, escolha **Modo: completo** no topo; essa escolha vale até recarregar a página. Matriz, gravidade e heading da tela passam a ser calculados a partir dos ângulos. A taxa só muda em pulseiras com firmware que aceite esse ajuste.

A aba **Corpo** usa as pulseiras juntas num esqueleto 3D. Clique num segmento do boneco para escolher a pulseira presa nele e calibre em três passos:

1. **Alinhar na mesa:** pulseiras deitadas, apontando para o mesmo lado.
2. **Calibrar postura:** pulseiras presas; a pessoa fica em pé, com os braços ao lado do corpo e as palmas voltadas para as coxas.
3. **Medir a frente:** a pessoa ergue os braços estendidos à frente, até a horizontal.

A aba mostra os ângulos articulares (ombro, cotovelo, punho e outros). **Gravar todas** inclui os segmentos e os ângulos em CSV. Sem magnetômetro, o rumo de cada pulseira deriva: se os segmentos parados se desalinharem, calibre a postura de novo. Com as pulseiras virtuais, **Simular movimento** mostra a aba funcionando sem nenhuma pulseira real.

## Nomes das pulseiras

O botão **✎ Renomear**, no topo do painel, dá um nome a cada pulseira:

- **Salvar**: só neste navegador (até 30 caracteres, com acentos). O nome aparece nas abas, nos cartões e nos arquivos gravados.
- **Gravar na pulseira**: grava o nome na própria pulseira (até 10 caracteres, sem acento). Ela passa a anunciá-lo em qualquer computador, inclusive na lista do Chrome, a partir da próxima conexão.

## Idioma / Language

O painel abre em português. O botão **English**, no topo, passa toda a interface para o inglês (e **Português** volta), sem desconectar as pulseiras. A escolha fica guardada no navegador e vale para todas as páginas. Os nomes dos arquivos gravados e das colunas dos CSVs são os mesmos nos dois idiomas; o `LEIAME.txt` sai no idioma escolhido.

**In English:** open https://diegocolombodias.github.io/bsn-painel/?lang=en or click **English** at the top of the page.

## Pulseira virtual (demonstração)

Para conhecer a interface sem uma pulseira, clique em **Conectar…** e escolha **BSN-DEMO · pulseira virtual**, ou abra direto https://diegocolombodias.github.io/bsn-painel/?demo. Os dados são **simulados no navegador**: nenhuma pulseira real está conectada e nada ali é medida. Funciona em qualquer navegador, sem Bluetooth. Uma faixa no topo avisa que é demonstração e permite simular a pulseira parada na mesa, em movimento livre ou dando 3 voltas sobre a mesa (para experimentar o teste de giro).

## Requisitos

- Computador com Bluetooth 4.0 (BLE) ligado.
- **Linux:** no Chrome, ative `chrome://flags/#enable-experimental-web-platform-features` (Enabled) e reinicie o navegador; sem isso o Chrome no Linux não oferece Bluetooth às páginas. A pulseira também precisa do firmware atualizado, que responde à troca de MTU (o firmware original não responde, e o Chrome no Linux não consegue descobrir os serviços). Fale com o responsável pelo projeto para atualizar a pulseira.
- Se a conexão falhar, use [`teste_bluetooth.html`](https://diegocolombodias.github.io/bsn-painel/teste_bluetooth.html), que mostra cada etapa da conexão.

## Arquivos

- `index.html`: o painel.
- `multi.html`: várias pulseiras, uma aba para cada e uma aba com todas.
- `bsn_ble.js`: conexão Web Bluetooth e decodificação dos fluxos da pulseira.
- `bsn_corpo.js`: aba Corpo (esqueleto, calibração, ângulos articulares e simulação).
- `bsn_demo.js`: pulseira virtual de demonstração (dados simulados).
- `bsn_filtros.js`: filtros, idênticos à referência em Python do projeto (diferença ≤ 7×10⁻⁷°).
- `bsn_i18n.js`: tradução da interface para o inglês (só o texto exibido). Texto novo na interface precisa da tradução nele.
- `teste_bluetooth.html`: diagnóstico da conexão.
