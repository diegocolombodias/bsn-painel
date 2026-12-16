# Painel BSN Bioxthica

Painel no navegador para a pulseira BSN Bioxthica: orientação 3D, gráficos dos sensores, calibração de nivelamento, teste de giro, filtros (Kalman, deriva, bias) e gravação em CSV. A página conecta direto na pulseira pelo Bluetooth do computador, **sem instalar nada**, e os dados não saem do computador.

**Abrir:** https://diegocolombodias.github.io/bsn-painel/

## Como usar

1. Abra o link no **Google Chrome** ou no **Microsoft Edge** (Windows, Linux, macOS ou Android). Firefox e Safari não têm Bluetooth para páginas.
2. Ligue a pulseira e clique em **Conectar à BSN**. Escolha **BIOXTHICA** na janela do navegador.
3. **Gravar CSV** baixa um `.zip` com um CSV por fluxo, ao parar a gravação.
4. A calibração ("Nivelar aqui") fica guardada no navegador, separada por pulseira.

## Requisitos

- Computador com Bluetooth 4.0 (BLE) ligado.
- **Linux:** a pulseira precisa do firmware atualizado, que responde à troca de MTU (o firmware original não responde, e o Chrome no Linux não consegue descobrir os serviços). Fale com o responsável pelo projeto para atualizar a pulseira.
- Se a conexão falhar, use [`teste_bluetooth.html`](https://diegocolombodias.github.io/bsn-painel/teste_bluetooth.html), que mostra cada etapa da conexão.

## Arquivos

- `index.html`: o painel.
- `bsn_ble.js`: conexão Web Bluetooth e decodificação dos fluxos da pulseira.
- `bsn_filtros.js`: filtros, idênticos à referência em Python do projeto (diferença ≤ 7×10⁻⁷°).
- `teste_bluetooth.html`: diagnóstico da conexão.
