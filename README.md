# Painel BSN Bioxthica

Painel no navegador para a pulseira BSN Bioxthica: orientação 3D, gráficos dos sensores, calibração de nivelamento, teste de giro, filtros (Kalman, deriva, bias) e gravação em CSV. A página conecta direto na pulseira pelo Bluetooth do computador, **sem instalar nada**, e os dados não saem do computador.

**Abrir:** https://diegocolombodias.github.io/bsn-painel/

## Como usar

1. Abra o link no **Google Chrome** ou no **Microsoft Edge** (Windows, Linux, macOS ou Android). Firefox e Safari não têm Bluetooth para páginas.
2. Ligue a pulseira, clique em **Conectar…** e escolha **Pulseira BSN real (Bluetooth)**. Na janela do navegador, escolha a pulseira (por exemplo **BIOX8**).
   - Logo depois de conectar, a pulseira se calibra: deixe-a **parada e deitada** sobre a mesa até o LED branco parar de piscar e ficar verde (~30 s). O painel mostra a contagem.
3. **Gravar CSV** baixa um `.zip` com um CSV por fluxo, ao parar a gravação.
4. A calibração ("Nivelar aqui") fica guardada no navegador, separada por pulseira.

## Pulseira virtual (demonstração)

Para conhecer a interface sem uma pulseira, clique em **Conectar…** e escolha **BSN-DEMO · pulseira virtual**, ou abra direto https://diegocolombodias.github.io/bsn-painel/?demo. Os dados são **simulados no navegador**: nenhuma pulseira real está conectada e nada ali é medida. Funciona em qualquer navegador, sem Bluetooth. Uma faixa no topo avisa que é demonstração e permite simular a pulseira parada na mesa, em movimento livre ou dando 3 voltas sobre a mesa (para experimentar o teste de giro).

## Requisitos

- Computador com Bluetooth 4.0 (BLE) ligado.
- **Linux:** no Chrome, ative `chrome://flags/#enable-experimental-web-platform-features` (Enabled) e reinicie o navegador; sem isso o Chrome no Linux não oferece Bluetooth às páginas. A pulseira também precisa do firmware atualizado, que responde à troca de MTU (o firmware original não responde, e o Chrome no Linux não consegue descobrir os serviços). Fale com o responsável pelo projeto para atualizar a pulseira.
- Se a conexão falhar, use [`teste_bluetooth.html`](https://diegocolombodias.github.io/bsn-painel/teste_bluetooth.html), que mostra cada etapa da conexão.

## Arquivos

- `index.html`: o painel.
- `bsn_ble.js`: conexão Web Bluetooth e decodificação dos fluxos da pulseira.
- `bsn_demo.js`: pulseira virtual de demonstração (dados simulados).
- `bsn_filtros.js`: filtros, idênticos à referência em Python do projeto (diferença ≤ 7×10⁻⁷°).
- `teste_bluetooth.html`: diagnóstico da conexão.
