// Idioma da interface: português (padrão) ou inglês. Só apresentação.
// O painel continua escrito e funcionando em português por dentro (estados, mensagens, chaves, dados
// guardados e CSVs não mudam); em inglês, este arquivo troca o texto exibido na página, assim que ele
// aparece. Em português nada é interceptado. A troca é ao vivo: não recarrega nem desconecta pulseiras.
//   Botão: qualquer elemento com data-idioma. Endereço: ?lang=en ou ?lang=pt.
//   Texto novo na interface: acrescente a tradução em EXATO (texto fixo) ou PADROES (com partes variáveis).
//   translate="no": não traduz (nomes dados pelo usuário). data-i18n="nomes": só PADROES, nunca EXATO.
"use strict";
(function (raiz) {
  const CHAVE = "bsn_idioma";

  // ------------------------------------------------------------ textos fixos
  const EXATO = {
    // --- painel: topo e avisos
    "BSN Bioxthica — painel de sensores": "BSN Bioxthica — sensor dashboard",
    "BSN Bioxthica · painel de sensores": "BSN Bioxthica · sensor dashboard",
    "desconectado": "disconnected", "conectado": "connected", "conectando": "connecting", "procurando": "searching", "erro": "error",
    "MAC (vazio = procurar)": "MAC (empty = search)",
    "Endereço MAC": "MAC address",
    "Nome da pulseira": "Bracelet name",
    "Salvar": "Save",
    "Só neste navegador: aparece no painel e nos arquivos gravados (Enter)": "This browser only: shown in the dashboard and in recorded files (Enter)",
    "Gravar na pulseira": "Write to bracelet",
    "Grava o nome na própria pulseira (até 10 caracteres, sem acento): ela passa a anunciá-lo em qualquer computador, a partir da próxima conexão":
      "Writes the name to the bracelet itself (up to 10 characters, no accents): it will advertise it to any computer from the next connection on",
    "Cancelar": "Cancel",
    "Dá um nome a esta pulseira (fica guardado neste navegador; vazio volta ao nome de fábrica)":
      "Gives this bracelet a name (stored in this browser; empty restores the factory name)",
    "✎ Renomear": "✎ Rename",
    "Conectar": "Connect", "Conectar…": "Connect…", "Desconectar": "Disconnect",
    "Bateria —": "Battery —",
    "Congela os gráficos para inspecionar com o cursor": "Freezes the charts so you can inspect them with the cursor",
    "Pausar": "Pause", "Continuar": "Continue",
    "Grava os fluxos ativos em CSV": "Records the active streams to CSV",
    "Grava os fluxos ativos em CSV (baixa um .zip ao parar)": "Records the active streams to CSV (downloads a .zip when stopped)",
    "Grava os fluxos ativos em CSV (pasta dados/)": "Records the active streams to CSV (dados/ folder)",
    "● Gravar CSV": "● Record CSV", "■ Parar gravação": "■ Stop recording",
    "Tema": "Theme", "Tema: auto": "Theme: auto", "Tema: claro": "Theme: light", "Tema: escuro": "Theme: dark",
    "Uma aba por pulseira e uma aba com todas": "One tab per bracelet and one tab with all of them",
    "Várias BSNs": "Multiple BSNs",
    "Escolha o dispositivo": "Choose the device",
    "Pulseira BSN real (Bluetooth)": "Real BSN bracelet (Bluetooth)",
    "— abre a lista de pulseiras do navegador": "— opens the browser's list of bracelets",
    "BSN-DEMO · pulseira virtual": "BSN-DEMO · virtual bracelet",
    "DEMONSTRAÇÃO": "DEMO",
    "— dados simulados no navegador, só para conhecer a interface": "— data simulated in the browser, just to explore the interface",
    "DEMONSTRAÇÃO · pulseira virtual.": "DEMO · virtual bracelet.",
    "Os dados são simulados no navegador; nenhuma pulseira real está conectada. Serve só para conhecer a interface: nada aqui é medida.":
      "The data are simulated in the browser; no real bracelet is connected. This is only for exploring the interface: nothing here is a measurement.",
    "Simular:": "Simulate:",
    "Parada na mesa": "Still on the table", "Movimento livre": "Free movement", "3 voltas sobre a mesa": "3 turns on the table",
    "agora: parada na mesa": "now: still on the table", "agora: movimento livre": "now: free movement",
    "agora: girando 3 voltas (use o Teste de giro: Iniciar antes, Parar depois)": "now: turning 3 times (use the Spin test: Start before, Stop after)",
    "agora: presa no corpo virtual (aba Corpo de Várias BSNs)": "now: attached to the virtual body (Body tab in Multiple BSNs)",
    "Deixe a pulseira": "Keep the bracelet", "parada e deitada": "still and lying flat",
    "sobre a mesa (face para cima ou para baixo) enquanto o LED branco pisca. Os dados já aparecem, mas espere o fim para gravar medidas.":
      "on the table (face up or face down) while the white LED blinks. Data already show up, but wait until it finishes before recording measurements.",
    "Calibração concluída": "Calibration complete",
    "(LED verde): pode mover a pulseira e gravar.": "(green LED): you can move the bracelet and record.",
    "Este navegador não tem Web Bluetooth. Abra esta página no Google Chrome ou no Microsoft Edge (Windows, Linux, macOS ou Android).":
      "This browser does not support Web Bluetooth. Open this page in Google Chrome or Microsoft Edge (Windows, Linux, macOS or Android).",
    "A conexão Bluetooth só funciona em páginas https (ou localhost).": "The Bluetooth connection only works on https pages (or localhost).",
    "Pulseira real indisponível neste navegador (sem Web Bluetooth).": "Real bracelet unavailable in this browser (no Web Bluetooth).",
    "modo de manutenção": "maintenance mode",

    // --- painel: modo, fluxos, filtros do topo
    "Modo": "Mode", "Taxa": "Rate", "completo": "full", "rastreamento": "tracking",
    "Rastreamento: só ângulos, acelerômetro e giroscópio, em taxa menor, para usar várias pulseiras ao mesmo tempo":
      "Tracking: only angles, accelerometer and gyroscope, at a lower rate, to use several bracelets at the same time",
    "este firmware não muda a taxa: ângulos a 52 Hz e raw a 10 Hz": "this firmware cannot change the rate: angles at 52 Hz and raw at 10 Hz",
    "ângulos na taxa escolhida; raw a 10 Hz": "angles at the chosen rate; raw at 10 Hz",
    "pacote único": "single packet",
    "Matriz, gravidade e heading da tela são calculados a partir dos ângulos": "The matrix, gravity and heading shown are computed from the angles",
    "Fluxos:": "Streams:", "Sinal": "Signal", "filtrado": "filtered", "bruto": "raw", "Janela": "Window",
    "quatérnio": "quaternion", "matriz": "matrix", "gravidade": "gravity",
    "euler filtrado": "filtered euler", "raw filtrado": "filtered raw", "gravidade filtrada": "filtered gravity",

    // --- painel: orientação 3D e gráficos
    "Orientação 3D": "3D orientation",
    "Setas = eixos do sensor (X, Y, Z); grade = plano da mesa. Use \"de frente\" ou \"de lado\" para conferir o nível.":
      "Arrows = sensor axes (X, Y, Z); grid = table plane. Use \"front\" or \"side\" to check the level.",
    "Fonte": "Source", "quatérnio (10 Hz)": "quaternion (10 Hz)", "transpor": "transpose",
    "Vista": "View", "perspectiva": "perspective", "de frente": "front", "de lado": "side", "de cima": "top",
    "Alinha a vista ao yaw atual": "Aligns the view with the current yaw", "Zerar yaw": "Zero yaw",
    "sem dados de orientação — ative o fluxo matriz ou quatérnio": "no orientation data — enable the matrix or quaternion stream",
    "agora": "now",
    "Ângulos corrigidos pela calibração de nivelamento.": "Angles corrected by the leveling calibration.",
    "Ângulos do sensor, sem calibração.": "Sensor angles, uncalibrated.",
    "Inclinação: roll e pitch (°)": "Tilt: roll and pitch (°)",
    "Fluxo euler (int32 Q16)": "Euler stream (int32 Q16)",
    "Filtrado (Kalman) a partir da matriz corrigida pela calibração; yaw no card Filtros": "Filtered (Kalman) from the calibration-corrected matrix; yaw is in the Filters card",
    "Bruto, da matriz de rotação, com a calibração; yaw no card Filtros": "Raw, from the rotation matrix, with calibration; yaw is in the Filters card",
    "Bruto, dos ângulos da pulseira, com a calibração; yaw no card Filtros": "Raw, from the bracelet's angles, with calibration; yaw is in the Filters card",
    "Fluxo euler do DMP, sem correção; yaw no card Filtros": "DMP euler stream, uncorrected; yaw is in the Filters card",
    "Acelerômetro (g)": "Accelerometer (g)", "Giroscópio (°/s)": "Gyroscope (°/s)", "Gravidade (m/s²)": "Gravity (m/s²)",
    "Fluxo raw · escala": "Raw stream · scale",
    "LSB/(°/s) (32 = 11Q5 do firmware)": "LSB/(°/s) (32 = firmware 11Q5)",
    "Fluxo gravity (float32)": "Gravity stream (float32)",
    "Valores atuais": "Current values",
    "Último pacote decodificado de cada fluxo (tabela equivalente aos gráficos)": "Last decoded packet of each stream (table equivalent of the charts)",
    "Fluxo": "Stream", "Campo": "Field", "Valor": "Value",

    // --- painel: calibração de nivelamento
    "Calibração de nivelamento": "Leveling calibration",
    "Corrige, neste computador, o desalinhamento entre o sensor e a placa (montagem do MPU-9250, offset do acelerômetro) e o bias do giroscópio. Não altera o firmware nem o que o BSN envia para outros apps.":
      "Corrects, on this computer, the misalignment between the sensor and the board (MPU-9250 mounting, accelerometer offset) and the gyroscope bias. It does not change the firmware or what the BSN sends to other apps.",
    "sem dados": "no data", "aplicar calibração": "apply calibration", "Inclinação": "Tilt", "Calibração": "Calibration",
    "Inclinação medida (sensor, média 1,5 s)": "Measured tilt (sensor, 1.5 s mean)",
    "Inclinação após calibração": "Tilt after calibration",
    "Bias do giroscópio (°/s)": "Gyroscope bias (°/s)",
    "Inclinação da mesa": "Table tilt", "Calibração salva": "Saved calibration", "nenhuma": "none",
    "BSN parado sobre a superfície de referência": "BSN still on the reference surface",
    "Nivelar aqui (1 posição)": "Level here (1 position)",
    "Separa o erro do sensor da inclinação da mesa": "Separates the sensor error from the table tilt",
    "2 posições (180°)": "2 positions (180°)", "1 posição": "1 position", "2 posições": "2 positions", "só com 2 posições": "2 positions only",
    "Remover": "Remove",
    "Deixe o BSN parado sobre a mesa e clique em \"Nivelar aqui\".": "Leave the BSN still on the table and click \"Level here\".",
    "sem dados suficientes": "not enough data", "sem dados (ative gravidade e raw)": "no data (enable gravity and raw)", "parado": "still",
    "Nivelar": "Leveling", "Posição 1 de 2": "Position 1 of 2", "Posição 2 de 2": "Position 2 of 2",
    "cancelado": "canceled", "o BSN não ficou parado por 45 s": "the BSN was not still within 45 s",
    "Agora gire o BSN 180° sobre a mesa, sem levantá-lo (encoste uma lateral numa régua ou na borda), solte e clique em Continuar.":
      "Now rotate the BSN 180° on the table without lifting it (rest one side against a ruler or the edge), release it and click Continue.",
    "Calibração removida.": "Calibration removed.",
    "calibração em andamento": "calibration in progress",

    // --- painel: teste de giro e manutenção
    "Teste de giro (360°)": "Spin test (360°)",
    "Apoie o BSN na mesa, clique em Iniciar e gire N voltas completas. Uma razão perto de 0,89 em todas as fontes indica a escala do giroscópio/DMP.":
      "Rest the BSN on the table, click Start and make N full turns. A ratio close to 0.89 in every source points to the gyroscope/DMP scale.",
    "Iniciar": "Start", "Parar": "Stop", "Zerar": "Reset",
    "Voltas esperadas": "Expected turns", "Fonte principal": "Main source",
    "yaw filtrado": "filtered yaw", "quatérnio (yaw)": "quaternion (yaw)", "giroscópio integrado": "integrated gyroscope",
    "0,0°": "0.0°",
    "Giro acumulado por fonte": "Accumulated rotation by source",
    "Acumulado": "Accumulated", "Voltas": "Turns", "Razão": "Ratio",
    "Giroscópio integrado: eixo": "Integrated gyroscope: axis",
    "com a escala do card Giroscópio. Os horários são do PC, então esta fonte é só indicativa.":
      "with the scale from the Gyroscope card. Timestamps come from the PC, so this source is only indicative.",
    "Manutenção · fator do giroscópio gravado na pulseira": "Maintenance · gyroscope factor stored in the bracelet",
    "Corrige a escala do giroscópio desta pulseira (o erro que acumula a cada volta). Faça o teste de giro acima com pelo menos 2 voltas, fonte heading ou euler.yaw, pare na marca e clique em Parar. O fator novo = fator em uso ÷ razão. Ele vale a partir da próxima conexão; depois repita o giro (razão ≈ 1,000).":
      "Corrects this bracelet's gyroscope scale (the error that builds up with every turn). Run the spin test above with at least 2 turns, source heading or euler.yaw, stop at the mark and click Stop. New factor = factor in use ÷ ratio. It takes effect from the next connection on; then repeat the rotation (ratio ≈ 1.000).",
    "Gravar fator na pulseira": "Write factor to bracelet",
    "conecte a pulseira": "connect the bracelet",
    "esta pulseira não tem o firmware com fator configurável (_gsf)": "this bracelet does not have the firmware with a configurable factor (_gsf)",
    "termine o teste de giro (Parar)": "finish the spin test (Stop)",
    "use a fonte heading ou euler.yaw no teste de giro": "use heading or euler.yaw as the source in the spin test",
    "faça o teste de giro primeiro": "run the spin test first",
    "Pulseira desconectada.": "Bracelet disconnected.",
    "Esta pulseira não tem o firmware com fator configurável (_gsf). Se ela acabou de ser atualizada, desconecte e conecte de novo.":
      "This bracelet does not have the firmware with a configurable factor (_gsf). If it has just been updated, disconnect and connect again.",
    "nenhum (padrão do firmware)": "none (firmware default)",
    "gravando…": "writing…",
    "Volta ao fator original da InvenSense/CPqD (sem correção). Clique de novo para gravar.":
      "Restores the original InvenSense/CPqD factor (no correction). Click again to write.",

    // --- painel: filtros
    "Filtros (Kalman)": "Filters (Kalman)",
    "Rodam neste computador sobre os dados do BLE: Kalman adaptativo (suave parado, ágil em movimento), compensação de deriva do yaw, bias do giroscópio e passa-baixa.":
      "They run on this computer over the BLE data: adaptive Kalman (smooth when still, agile when moving), yaw drift compensation, gyroscope bias and low-pass.",
    "Zera estados, deriva e bias aprendidos": "Resets the learned states, drift and bias", "Reiniciar filtros": "Reset filters",
    "Yaw (°): bruto × filtrado — em repouso o filtrado não deve derivar": "Yaw (°): raw × filtered — at rest, the filtered one should not drift",
    "Estado dos filtros": "Filter state",
    "Deriva do yaw estimada": "Estimated yaw drift", "Deriva removida (acumulada)": "Drift removed (accumulated)",
    "Ruído últimos 5 s · roll / pitch (desvio padrão)": "Noise over the last 5 s · roll / pitch (standard deviation)",
    "Parâmetros": "Parameters", "q movimento": "q moving", "q parado": "q still", "passa-baixa (Hz)": "low-pass (Hz)", "escala do yaw": "yaw scale",
    "compensar deriva": "compensate drift", "bias online": "online bias", "velocidade zero parado": "zero rate when still",
    "escala = esperado / medido (heading) do último teste de giro": "scale = expected / measured (heading) from the last spin test",
    "Usar razão do teste de giro": "Use spin test ratio",
    "q maior = acompanha movimentos rápidos com menos atraso e mais ruído; r = ruído do DMP (~0,8 °²). Escala do yaw corrige o erro sistemático (ex.: 360/320 = 1,125).":
      "larger q = follows fast movements with less lag and more noise; r = DMP noise (~0.8 °²). Yaw scale corrects the systematic error (e.g. 360/320 = 1.125).",
    "parado · suavização forte": "still · strong smoothing", "em movimento · modo ágil": "moving · agile mode",
    "Faça antes o teste de giro (pelo menos 1/4 de volta medida pelo heading).": "Run the spin test first (at least 1/4 turn measured by the heading).",

    // --- painel: dispositivo
    "Dispositivo": "Device",
    "Configuração lida ao conectar (somente leitura neste painel)": "Configuration read on connection (read-only in this dashboard)",
    "Configuração": "Configuration", "Característica": "Characteristic",
    "Fusão: freq u8 + features u32 (escrita sem efeito)": "Fusion: freq u8 + features u32 (writing has no effect)",
    "Nome curto": "Short name",
    "Parâmetros de conexão (min/max intervalo, latência, timeout)": "Connection parameters (min/max interval, latency, timeout)",
    "Versão de firmware": "Firmware version",
    "Calibração da detecção de movimento (enabled, threshold, 2x u32)": "Motion detection calibration (enabled, threshold, 2x u32)",
    "Parâmetros de anúncio (intervalo, timeout)": "Advertising parameters (interval, timeout)",
    "URL Eddystone": "Eddystone URL", "Nível de bateria (%)": "Battery level (%)",
    "version: não definida (ff ff ff)": "version: not set (ff ff ff)",
    "version: virtual (demonstração)": "version: virtual (demo)", "text: (demonstração)": "text: (demo)",

    // --- conexão (bsn_ble.js e bsn_demo.js)
    "este navegador não tem Web Bluetooth: use Chrome ou Edge (página em https ou localhost)":
      "this browser does not support Web Bluetooth: use Chrome or Edge (page on https or localhost)",
    "use de 1 a 10 caracteres, sem acento": "use 1 to 10 characters, no accents",
    "pulseira sem conexão": "bracelet not connected", "sem conexão": "not connected",
    "pulseira sem conexão ou sem o firmware _gsf": "bracelet not connected or without the _gsf firmware",
    "modo ou divisor inválido": "invalid mode or divider",
    "conexão perdida — aguardando a pulseira reiniciar…": "connection lost — waiting for the bracelet to restart…",
    "a pulseira parou de mandar dados — reiniciando a conexão…": "the bracelet stopped sending data — restarting the connection…",
    "servidor do painel indisponível": "dashboard server unavailable",

    // --- várias pulseiras
    "BSN Bioxthica — várias pulseiras": "BSN Bioxthica — multiple bracelets",
    "BSN Bioxthica · várias pulseiras": "BSN Bioxthica · multiple bracelets",
    "Vale para todas as pulseiras. Rastreamento: só ângulos, acelerômetro e giroscópio, em taxa menor, para caber mais pulseiras no mesmo Bluetooth":
      "Applies to all bracelets. Tracking: only angles, accelerometer and gyroscope, at a lower rate, to fit more bracelets on the same Bluetooth adapter",
    "mudando…": "changing…",
    "Inicia ou para a gravação de CSV em todas as pulseiras conectadas (cada uma baixa o próprio .zip)":
      "Starts or stops CSV recording on all connected bracelets (each one downloads its own .zip)",
    "● Gravar todas": "● Record all", "■ Parar todas": "■ Stop all", "Nenhuma pulseira conectada": "No bracelet connected",
    "Painel com uma pulseira só": "Dashboard for a single bracelet", "Uma BSN": "Single BSN", "Pulseiras": "Bracelets",
    "Nenhuma pulseira conectada ainda. Em cada aba de pulseira, clique em": "No bracelet connected yet. In each bracelet tab, click",
    "e escolha a pulseira (ou a pulseira virtual de demonstração). Use": "and choose the bracelet (or the virtual demo bracelet). Use",
    "+ Adicionar BSN": "+ Add BSN",
    "para abrir uma aba para cada pulseira.": "to open one tab per bracelet.",
    "Cada aba é o painel completo daquela pulseira: gráficos, 3D, calibração, filtros e gravação. Esta aba mostra o resumo de todas lado a lado.":
      "Each tab is the full dashboard of that bracelet: charts, 3D, calibration, filters and recording. This tab shows a summary of all of them side by side.",
    "Corpo": "Body",
    "As pulseiras juntas no esqueleto: escolha onde cada uma está presa": "All bracelets together on the skeleton: choose where each one is attached",
    "fechar?": "close?", "Fecha a aba (desconecta a pulseira)": "Closes the tab (disconnects the bracelet)",
    "Abre uma aba para mais uma pulseira; conecte por Conectar… dentro dela": "Opens a tab for another bracelet; connect with Connect… inside it",
    "Abrir aba": "Open tab",
    "Pulseira virtual de demonstração: dados simulados": "Virtual demo bracelet: simulated data",

    // --- aba Corpo: segmentos e articulações
    "Pelve": "Pelvis", "Tronco": "Trunk", "Cabeça": "Head",
    "Braço direito": "Right upper arm", "Braço esquerdo": "Left upper arm",
    "Antebraço direito": "Right forearm", "Antebraço esquerdo": "Left forearm",
    "Mão direita": "Right hand", "Mão esquerda": "Left hand",
    "Coxa direita": "Right thigh", "Coxa esquerda": "Left thigh",
    "Perna direita": "Right shank", "Perna esquerda": "Left shank",
    "Pé direito": "Right foot", "Pé esquerdo": "Left foot",
    "Tronco sobre a pelve": "Trunk relative to pelvis", "Pescoço": "Neck",
    "Ombro direito": "Right shoulder", "Ombro esquerdo": "Left shoulder",
    "Cotovelo direito": "Right elbow", "Cotovelo esquerdo": "Left elbow",
    "cotovelo direito": "right elbow", "cotovelo esquerdo": "left elbow",
    "Punho direito": "Right wrist", "Punho esquerdo": "Left wrist",
    "Quadril direito": "Right hip", "Quadril esquerdo": "Left hip",
    "Joelho direito": "Right knee", "Joelho esquerdo": "Left knee",
    "Tornozelo direito": "Right ankle", "Tornozelo esquerdo": "Left ankle",
    "direito": "right", "esquerdo": "left",
    "flexão": "flexion", "abdução": "abduction", "rotação interna": "internal rotation", "pronação": "pronation",
    "desvio radial": "radial deviation", "dorsiflexão": "dorsiflexion", "inclinação à direita": "right lateral bending", "rotação à esquerda": "left rotation",

    // --- aba Corpo: interface
    "de lado (direito)": "side (right)", "Altura": "Height", "frente": "front",
    "Esqueleto: clique num segmento para escolher a pulseira dele": "Skeleton: click a segment to choose its bracelet",
    "Arraste para girar a vista. Clique num segmento para escolher a pulseira dele. Linha tracejada: segmento com pulseira, mas ainda sem a calibração completa (postura e frente).":
      "Drag to rotate the view. Click a segment to choose its bracelet. Dashed line: segment with a bracelet but not yet fully calibrated (posture and front).",
    "Pulseiras no corpo": "Bracelets on the body",
    "Pulseira no punho, como relógio:": "Bracelet on the wrist, like a watch:", "Antebraço": "Forearm",
    ". Pulseira no alto do braço, perto do ombro:": ". Bracelet high on the arm, near the shoulder:", "Braço": "Upper arm",
    "Segmento": "Segment", "Pulseira": "Bracelet",
    "Mesa": "Table", "(se alguma reconectou)": "(if any bracelet reconnected)",
    "Pulseiras paradas, deitadas na mesa,": "Bracelets still, lying flat on the table,", "lado a lado e iguais": "side by side and identical",
    ": a mesma face para cima e a mesma ponta (por exemplo, o fecho) virada para o mesmo lado, encostadas numa borda reta.":
      ": the same face up and the same end (for example, the clasp) pointing the same way, resting against a straight edge.",
    "Duas pulseiras lado a lado, iguais, com as setas para o mesmo lado": "Two bracelets side by side, identical, with the arrows pointing the same way",
    "iguais,": "identical,", "mesma ponta": "same end", "para cá": "this way",
    "Alinhar na mesa": "Align on table",
    "Postura": "Posture",
    "Prenda as pulseiras. A pessoa fica em pé, parada, com os braços ao lado do corpo e as palmas voltadas para as coxas, sem torcer o punho.":
      "Attach the bracelets. The person stands still, arms at their sides and palms facing the thighs, without twisting the wrists.",
    "Calibrar postura": "Calibrate posture",
    "Frente": "Front", "(obrigatório)": "(required)",
    "Clique e a pessoa ergue os braços": "Click, and the person raises their arms", "pela frente": "forward",
    "do corpo, não pelos lados, até a horizontal, com os": ", in front of the body, not sideways, up to horizontal, with",
    "cotovelos esticados": "elbows straight", "e as": "and", "palmas voltadas uma para a outra": "palms facing each other",
    "(polegares para cima, sem virar a palma para cima nem para baixo), e segura até 5 s (termina antes se ficar firme). O painel recusa se o cotovelo dobrar ou o antebraço girar. Sem pulseira nos braços, ela inclina o tronco à frente.":
      "(thumbs up, without turning the palms up or down), and holds for up to 5 s (it ends sooner if steady). The dashboard rejects the measurement if the elbow bends or the forearm rotates. With no bracelet on the arms, the person leans the trunk forward instead.",
    "Pessoa de lado: o braço sobe pela frente até a horizontal": "Person seen from the side: the arm rises forward up to horizontal",
    "pela frente,": "forward,", "até a horizontal": "up to horizontal",
    "Medir a frente": "Measure front",
    "Simular movimento": "Simulate movement",
    "Só as pulseiras virtuais: o boneco virtual faz a postura N, ergue os braços e depois se exercita.":
      "Virtual bracelets only: the virtual figure takes the N-pose, raises its arms and then exercises.",
    "Ângulos articulares": "Joint angles",
    "— nenhuma —": "— none —",
    "calibre a postura": "calibrate the posture", "reconectou: calibre a postura de novo": "reconnected: calibrate the posture again",
    "meça a frente (passo 3)": "measure the front (step 3)",
    "Tirar a pulseira deste segmento": "Remove the bracelet from this segment",
    "Nenhuma pulseira associada ainda.": "No bracelet assigned yet.",
    "Nem todas estão deitadas.": "Not all of them are lying flat.",
    "Ainda não calibrada.": "Not calibrated yet.", "Depois da postura.": "After the posture.",
    "Falta medir: os ângulos aparecem depois deste passo.": "Not measured yet: the angles appear after this step.",
    "Aparecem depois de medir a frente (passo 3).": "They appear after the front is measured (step 3).",
    "Aparecem depois da calibração de postura e da frente.": "They appear after the posture and front calibration.",
    "* Segmento de referência sem pulseira: suposto parado na postura N.": "* Reference segment without a bracelet: assumed still in the N-pose.",
    "Sem magnetômetro, o rumo de cada pulseira deriva: se os segmentos parados se desalinharem, calibre a postura de novo.":
      "Without a magnetometer, each bracelet's heading drifts: if still segments become misaligned, calibrate the posture again.",
    "simulação iniciada": "simulation started",
    "postura N: clique em Calibrar postura": "N-pose: click Calibrate posture", "erguendo os braços à frente": "raising the arms forward",
    "braços à frente: clique em Medir a frente": "arms forward: click Measure front", "voltando à postura N": "returning to the N-pose",
    "exercícios de ombro, cotovelo e antebraço": "shoulder, elbow and forearm exercises",
    // andamento e erros da calibração
    "Medindo…": "Measuring…", "Começando…": "Starting…", "Cancelado.": "Canceled.", "tempo esgotado": "timed out",
    "associe a um segmento ao menos uma pulseira conectada e com dados": "assign at least one connected bracelet with data to a segment",
    "Deixe as pulseiras paradas na mesa…": "Keep the bracelets still on the table…", "Postura N, parado…": "N-pose, hold still…",
    "Erga os braços estendidos à frente, até a horizontal, palmas uma para a outra.": "Raise your straight arms forward, up to horizontal, palms facing each other.",
    "Corrija a postura:": "Correct the posture:",
    "calibre a postura antes (passo 2)": "calibrate the posture first (step 2)",
    "nenhuma pulseira conectada foi calibrada na postura: calibre a postura de novo": "no connected bracelet was calibrated in the posture step: calibrate the posture again",
    "a frente sai das pulseiras do braço, do antebraço, da mão ou do tronco; associe uma delas":
      "the front is measured from bracelets on the upper arm, forearm, hand or trunk; assign one of them",
    "nenhuma pulseira de braço ou de tronco girou o bastante": "no arm or trunk bracelet rotated enough",
    "Os braços tremeram um pouco; se os ângulos parecerem estranhos, repita.": "The arms shook a little; if the angles look odd, repeat.",

    // --- LEIAME dos arquivos gravados (os nomes dos arquivos e das colunas não mudam)
    "Uma pasta por pulseira, com os mesmos CSVs do .zip individual dela (um por fluxo).": "One folder per bracelet, with the same CSVs as its individual .zip (one per stream).",
    "Coluna t: segundos desde 1/1/1970 (horário Unix), hora em que o computador recebeu a amostra;": "Column t: seconds since 1970-01-01 (Unix time), when the computer received the sample;",
    "o mesmo relógio para todas as pulseiras. O firmware não manda horário de medição, então há um": "the same clock for all bracelets. The firmware does not send a measurement time, so there is a",
    "atraso de alguns milissegundos, variável, entre a medição e a chegada.": "variable delay of a few milliseconds between measurement and arrival.",
    "todas_alinhadas.csv: roll, pitch e yaw (graus) de todas as pulseiras numa base de tempo comum de 50 Hz,": "todas_alinhadas.csv: roll, pitch and yaw (degrees) of all bracelets on a common 50 Hz time base,",
    "por interpolação linear (o yaw pelo caminho mais curto através de ±180°), só no intervalo em que todas": "by linear interpolation (yaw along the shortest path across ±180°), only over the interval in which all",
    "euler_f = ângulos filtrados e calibrados no painel; euler = os enviados pela pulseira.": "euler_f = angles filtered and calibrated in the dashboard; euler = those sent by the bracelet.",
    "corpo_*.csv: segmentos e ângulos articulares da aba Corpo; ver corpo_LEIAME.txt.": "corpo_*.csv: segments and joint angles from the Body tab; see corpo_LEIAME.txt.",
    "Sem intervalo comum a todas as pulseiras: todas_alinhadas.csv ficou só com o cabeçalho.": "No interval common to all bracelets: todas_alinhadas.csv contains only the header.",
    "Base de tempo: 50 Hz; cada linha repete a última amostra recebida de cada pulseira (sem interpolação).": "Time base: 50 Hz; each row repeats the last sample received from each bracelet (no interpolation).",
    "t: segundos desde 1/1/1970, relógio deste computador.": "t: seconds since 1970-01-01, this computer's clock.",
    "corpo_segmentos.csv: quatérnio (w, x, y, z) de cada segmento, do segmento para o referencial do corpo.": "corpo_segmentos.csv: quaternion (w, x, y, z) of each segment, from the segment to the body frame.",
    "Corpo: x = frente da pessoa, y = esquerda, z = cima. Segmento: X = frente, Y = ao longo do segmento": "Body: x = person's front, y = left, z = up. Segment: X = front, Y = along the segment",
    "(para o lado proximal), Z = direita; na postura N todos coincidem. _ok = 0: sem calibração válida ou sem dados.": "(toward the proximal end), Z = right; in the N-pose they all coincide. _ok = 0: no valid calibration or no data.",
    "corpo_angulos.csv: ângulos articulares em graus, 0 na postura N (em pé, braços ao lado, palmas para as coxas).": "corpo_angulos.csv: joint angles in degrees, 0 in the N-pose (standing, arms at the sides, palms facing the thighs).",
    "Sequência Z-X-Y do segmento distal em relação ao proximal (Z = direita, X = frente, Y = longo).": "Z-X-Y sequence of the distal segment relative to the proximal one (Z = right, X = front, Y = long axis).",
    "Sinais: flexão +; abdução +; rotação interna +; pronação +; desvio radial +; inclinação à direita +;": "Signs: flexion (flexao) +; abduction (abducao) +; internal rotation (rotacao_interna) +; pronation (pronacao) +; radial deviation (desvio_radial) +; right lateral bending (inclinacao_direita) +;",
    "rotação à esquerda +; dorsiflexão +. _parcial = 1: o segmento proximal não tem pulseira e foi suposto": "left rotation (rotacao_esquerda) +; dorsiflexion (dorsiflexao) +. _parcial = 1: the proximal segment has no bracelet and was assumed",
    "parado na postura N.": "still in the N-pose.",
    "Limitação: sem magnetômetro, o rumo de cada pulseira deriva; ângulos que dependem do rumo relativo": "Limitation: without a magnetometer, each bracelet's heading drifts; angles that depend on the relative heading",
    "(rotação do ombro, abdução) pioram com o tempo desde a calibração.": "(shoulder rotation, abduction) get worse with time since calibration.",
    "Eventos:": "Events:",
    "mesa: rumos alinhados": "table: headings aligned",
    "calibração de postura descartada (rumos realinhados)": "posture calibration discarded (headings realigned)",

    // --- teste_bluetooth.html
    "BSN · teste de conexão Web Bluetooth": "BSN · Web Bluetooth connection test",
    "BSN · teste de conexão pelo navegador": "BSN · browser connection test",
    "Conecta direto na pulseira (Web Bluetooth) e mostra o Euler 0403. Use Chrome ou Edge.": "Connects directly to the bracelet (Web Bluetooth) and shows Euler 0403. Use Chrome or Edge.",
    "Conectar à BSN": "Connect to BSN", "mostrar todos os dispositivos": "show all devices", "taxa": "rate",
    "Este navegador não oferece Web Bluetooth. Abra no Chrome ou Edge (no Linux, pode ser preciso ativar chrome://flags/#enable-experimental-web-platform-features).":
      "This browser does not offer Web Bluetooth. Open it in Chrome or Edge (on Linux you may need to enable chrome://flags/#enable-experimental-web-platform-features).",
    "navigator.bluetooth indisponível": "navigator.bluetooth unavailable",
    "primeira notificação Euler recebida": "first Euler notification received",
    "abrindo a janela de escolha do dispositivo...": "opening the device chooser...",
    "conectando ao GATT...": "connecting to GATT...",
    "descobrindo o serviço de movimento (0400)...": "discovering the motion service (0400)...",
    "característica Euler (0403) encontrada": "Euler characteristic (0403) found",
    "notificações do Euler ligadas; aguardando dados...": "Euler notifications on; waiting for data...",
    "notificações desligadas": "notifications off",
  };

  // ------------------------------------------------------------ textos com partes variáveis
  // {0}, {1}…: parte variável; na tradução, {0} sai como está (números, nomes) e {0!} sai traduzida.
  // {0:regex} no português restringe o que a parte aceita. O primeiro padrão que casar vale.
  const EST = "conectado|conectando|procurando|erro|desconectado";
  const ANG = "flexão|abdução|rotação interna|pronação|desvio radial|dorsiflexão|inclinação à direita|rotação à esquerda";
  const PADROES = [
    // status e conexão
    ["conexão perdida — procurando a pulseira (tentativa {0})…", "connection lost — looking for the bracelet (attempt {0})…"],
    ["conexão perdida — reconectando (tentativa {0})…", "connection lost — reconnecting (attempt {0})…"],
    [`{0:${EST}} — {1} · gravando`, "{0!} — {1!} · recording"],
    [`{0:${EST}} · gravando`, "{0!} · recording"],
    [`{0:${EST}} — {1}`, "{0!} — {1!}"],
    [`{0}: {1:${EST}} — {2}`, "{0}: {1!} — {2!}"],
    [`{0}: {1:${EST}}`, "{0}: {1!}"],
    ["{0} — no Linux, a BSN precisa do firmware que responde à troca de MTU (ver README)", "{0} — on Linux, the BSN needs the firmware that answers the MTU exchange (see README)"],
    ["fluxo {0}: {1}", "stream {0}: {1}"],
    ["erro: {0}", "error: {0}"],
    ["a pulseira recusou: {0}", "the bracelet refused: {0}"],
    ["fator fora da faixa {0}", "factor out of range {0}"],
    ["nome de fábrica: {0}", "factory name: {0}"],
    ["Bateria {0}%", "Battery {0}%"], ["Bateria: {0}%", "Battery: {0}%"],
    ["Gravando no navegador (baixa um .zip ao parar)", "Recording in the browser (downloads a .zip when stopped)"],
    ["Gravando {0}", "Recording {0}"],
    ["Este navegador {0}. Para conhecer a interface, use a pulseira virtual de demonstração (Conectar…).",
      (g) => `${t(`Este navegador ${g[0]}.`)} To explore the interface, use the virtual demo bracelet (Connect…).`],
    ["A conexão Bluetooth {0}. Para conhecer a interface, use a pulseira virtual de demonstração (Conectar…).",
      (g) => `${t(`A conexão Bluetooth ${g[0]}.`)} To explore the interface, use the virtual demo bracelet (Connect…).`],
    ["Calibrando a BSN: mais {0} s.", "Calibrating the BSN: {0} s left."],
    ["Nome \"{0}\" gravado na pulseira: ela passa a anunciá-lo a partir da próxima conexão (desconecte e conecte de novo).",
      "Name \"{0}\" written to the bracelet: it will advertise it from the next connection on (disconnect and connect again)."],
    ["Não gravou na pulseira: {0}", "Not written to the bracelet: {0!}"],
    ["Não gravou: {0}", "Not written: {0!}"],
    ["não mudou: {0}", "not changed: {0!}"],
    ["pacote único · perda {0}%", "single packet · loss {0}%"],
    // calibração de nivelamento
    ["em movimento ({0})", "moving ({0})"],
    ["{0}° ✓ nivelado", "{0}° ✓ level"],
    ["{0}: aguardando o BSN ficar parado — {1}", "{0!}: waiting for the BSN to be still — {1!}"],
    ["{0}: medindo… {1} s (não toque no BSN)", "{0!}: measuring… {1} s (do not touch the BSN)"],
    ["{0}: movimento detectado, recomeçando…", "{0!}: movement detected, starting over…"],
    ["Calibrado: corrigida inclinação de {0}° e bias do giroscópio. Inclui a inclinação da mesa — use \"2 posições\" para separar.",
      "Calibrated: corrected a tilt of {0}° and the gyroscope bias. This includes the table tilt — use \"2 positions\" to separate them."],
    ["Calibrado: erro do sensor {0}°, mesa inclinada {1}° (giro medido {2}).", "Calibrated: sensor error {0}°, table tilted {1}° (measured rotation {2})."],
    ["Calibração não concluída: {0}", "Calibration not completed: {0!}"],
    ["o giro medido foi {0}°, esperado ~180°. Repita.", "the measured rotation was {0}°, expected ~180°. Repeat."],
    ["Calibração carregada ({0}, {1}).", "Calibration loaded ({0!}, {1})."],
    ["{0:[12] posiç(?:ão|ões)} · {1}", "{0!} · {1}"],
    // teste de giro, fator e filtros
    ["razão {0} fora de {1}: confira as voltas e repita o giro", "ratio {0} outside {1}: check the turns and repeat the rotation"],
    ["razão {0} → {1}", "ratio {0} → {1}"],
    ["razão {0}", "ratio {0}"],
    ["medindo há {0} s · esperado {1}°", "measuring for {0} s · expected {1}°"],
    ["faça o teste com pelo menos {0} voltas", "run the test with at least {0} turns"],
    ["fator {0} fora da faixa da pulseira ({1})", "factor {0} outside the bracelet's range ({1})"],
    ["Em uso: {0} · gravado: {1} · o gravado vale a partir da próxima conexão: desconecte e conecte de novo.",
      "In use: {0} · stored: {1!} · the stored one takes effect from the next connection on: disconnect and connect again."],
    ["Em uso: {0} · gravado: {1}", "In use: {0} · stored: {1!}"],
    ["Gravar fator na pulseira ({0})", "Write factor to bracelet ({0})"],
    ["Restaurar padrão ({0})", "Restore default ({0})"],
    ["Confirmar: gravar {0}?", "Confirm: write {0}?"],
    ["Fator {0} gravado. Desconecte e conecte de novo para ele valer (o LED branco volta a piscar), depois repita o teste de giro: a razão deve ficar perto de 1,000.",
      "Factor {0} written. Disconnect and connect again for it to take effect (the white LED will blink again), then repeat the spin test: the ratio should be close to 1.000."],
    ["Razão {0}: {1}. Clique de novo para gravar.", "Ratio {0}: {1}. Click again to write."],
    ["bruto {0} → filtrado {1}", "raw {0} → filtered {1}"],
    // várias pulseiras
    ["Pulseira {0:\\d+}", "Bracelet {0}"],
    ["Todas ({0})", "All ({0})"],
    ["{0:\\d+} de {1:\\d+} conectada{2:s?}", "{0} of {1} connected"],
    ["últimos {0} s", "last {0} s"],
    ["Euler {0} Hz · perda {1}%", "Euler {0} Hz · loss {1}%"],
    ["Calibrando: mais {0} s (deixe a pulseira parada e deitada)", "Calibrating: {0} s left (keep the bracelet still and lying flat)"],
    ["· aba {0:\\d+}", "· tab {0}"],
    // aba Corpo: lista de pulseiras (o nome sai como está)
    ["{0} · hoje em {1}", (g) => `${semExato(g[0])} · now on ${t(g[1])}`],
    ["{0} (desconectada)", "{0} (disconnected)"],
    ["{0} (aba fechada)", "{0} (tab closed)"],
    // etiqueta do boneco: "segmento: pulseira"
    ["{0}: {1} · calibrar", (g) => `${t(g[0])}: ${g[1]} · calibrate`],
    // aba Corpo: situação de cada passo
    ["{0} com a outra face para cima: vire para ficarem iguais.", "{0} with the other face up: turn over so they all match."],
    ["{0} com a outra face para cima: deite todas com a mesma face para cima", "{0} with the other face up: lay them all with the same face up"],
    ["Rumo relativo: {0}", "Relative heading: {0}"],
    ["Calibrada às {0} (há {1} min), {2} pulseira(s).", "Calibrated at {0} ({1} min ago), {2} bracelet(s)."],
    ["Medida: {0}° em relação à mesa.", "Measured: {0}° relative to the table."],
    ["* Segmento de referência sem pulseira: suposto parado na postura N. {0}", "* Reference segment without a bracelet: assumed still in the N-pose. {0!}"],
    ["fase: {0}", "phase: {0!}"],
    [`{0:${ANG}} {1:[^ ]+°} · {2}`, "{0!} {1} · {2!}"],
    [`{0:${ANG}} {1:[^ ]+°}`, "{0!} {1}"],
    // aba Corpo: andamento, resultados e erros
    ["Não concluído: {0}. Clique de novo para repetir.", "Not completed: {0!}. Click again to repeat."],
    ["✓ Rumos alinhados. Diferença que havia: {0}. Agora calibre a postura (passo 2).", "✓ Headings aligned. Previous difference: {0}. Now calibrate the posture (step 2)."],
    ["✓ Postura calibrada ({0} pulseira(s)). Agora meça a frente (passo 3).", "✓ Posture calibrated ({0} bracelet(s)). Now measure the front (step 3)."],
    ["✓ Frente medida com {0:\\d+} pulseira(s). Pode baixar os braços: os ângulos já aparecem.{1:.*?}",
      (g) => `✓ Front measured with ${g[0]} bracelet(s). You can lower the arms: the angles are now shown.` +
        (g[1].includes("tremeram") ? " " + t("Os braços tremeram um pouco; se os ângulos parecerem estranhos, repita.") : "") +
        (/Atenção:/.test(g[1]) ? " " + t(g[1].slice(g[1].indexOf("Atenção:"))) : "")],
    ["Atenção: o eixo do movimento saiu {0}° da horizontal; repita com os braços subindo bem à frente.",
      "Warning: the movement axis was {0}° off horizontal; repeat, raising the arms straight forward."],
    ["Segure assim… {0} s", "Hold it there… {0} s"],
    ["{0} ({1:\\d+} s)", "{0!} ({1} s)"],
    ["{0:Deixe as pulseiras paradas na mesa…|Postura N, parado…|Erga os braços .*? outra\\.|Corrija a postura:} {1}.", "{0!} {1!}."],
    ["segure parado ({0} mexeu {1}°)", "hold still ({0} moved {1}°)"],
    ["{0}: poucos dados", "{0}: too little data"],
    ["Giro: {0}° (precisa de 45° ou mais)", "Rotation: {0}° (45° or more needed)"],
    ["{0} não está deitada (inclinação de {1}°)", "{0} is not lying flat (tilt of {1}°)"],
    ["{0} · {1:(?:cotovelo|antebraço) .*}", "{0!} · {1!}"],
    ["{0:cotovelo .*?}; {1:antebraço .*}", "{0!}; {1!}"],
    ["cotovelo {0:\\S+} dobrado {1}°, estique o braço", "{0!} elbow bent {1}°, straighten the arm"],
    ["antebraço {0:\\S+} girado {1}°, palma voltada para a outra mão, polegar para cima", "{0!} forearm rotated {1}°, palm facing the other hand, thumb up"],
    // LEIAME dos arquivos gravados
    ["Gravação de {0} pulseira(s) pelo painel BSN (multi.html), iniciada em {1}.", "Recording of {0} bracelet(s) with the BSN dashboard (multi.html), started at {1}."],
    ["têm dados. Fonte de cada pulseira: {0:.*?}.", "have data. Source for each bracelet: {0}."],
    ["Intervalo comum: {0} a {1} ({2} linhas).", "Common interval: {0} to {1} ({2} rows)."],
    ["Aba Corpo do painel BSN: gravação iniciada em {0}.", "Body tab of the BSN dashboard: recording started at {0}."],
    ["Altura usada no boneco: {0} m. Pulseiras: {1}.", (g) => `Height used for the figure: ${g[0]} m. Bracelets: ` +
      g[1].split("; ").map((x) => { const i = x.indexOf(" = "); return i < 0 ? t(x) : t(x.slice(0, i)) + x.slice(i); }).join("; ") + "."],
    ["{0:\\d+:\\d+:\\d+} {1}", "{0} {1!}"],
    ["postura N calibrada ({0} pulseira(s)); falta medir a frente", "N-pose calibrated ({0} bracelet(s)); front still to be measured"],
    ["frente medida: ψ = {0}° (eixo {1}° fora da horizontal, {2} pulseira(s))", "front measured: ψ = {0}° (axis {1}° off horizontal, {2} bracelet(s))"],
    // teste_bluetooth.html
    ["navegador: {0}", "browser: {0}"], ["contexto seguro: {0}", "secure context: {0}"],
    ["adaptador Bluetooth disponível: {0}", "Bluetooth adapter available: {0}"],
    ["recebendo: {0}", "receiving: {0}"], ["escolhido: {0}", "chosen: {0}"], ["conectado em {0} s", "connected in {0} s"],
    ["serviço encontrado em {0} s", "service found in {0} s"], ["versão de firmware (0304): {0}", "firmware version (0304): {0}"],
    ["leitura da versão: {0}", "reading the version: {0}"], ["bateria: {0}%", "battery: {0}%"], ["leitura da bateria: {0}", "reading the battery: {0}"],
    ["ERRO: {0}", "ERROR: {0}"],
    // genéricos, por último
    ["{0} *", "{0!} *"],
    [`{0:Pelve|Tronco|Cabeça|(?:Braço|Antebraço|Mão|Coxa|Perna|Pé) \\S+}: {1}`, "{0!}: {1}"],
  ].map(([pt, en]) => {
    const re = pt.split(/(\{\d+(?::.*?)?\}(?!\}))/).map((p, i) => i % 2 === 0 ? p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      : `(${p.includes(":") ? p.slice(p.indexOf(":") + 1, -1) : ".+?"})`).join("");
    return { re: new RegExp(`^${re}$`), en };
  });

  // ------------------------------------------------------------ tradução de um texto
  let idioma = "pt";
  function porPadrao(s) {
    for (const p of PADROES) {
      const m = p.re.exec(s);
      if (!m) continue;
      const g = m.slice(1);
      return typeof p.en === "function" ? p.en(g) : p.en.replace(/\{(\d+)(!?)\}/g, (_, i, tr) => (tr ? t(g[i]) : g[i]));
    }
    return s;
  }
  function traduzir(texto, soPadroes) {
    if (idioma === "pt" || typeof texto !== "string" || !/[a-zà-ú]|0,0°/i.test(texto)) return texto;
    const nu = texto.trim(), s = nu.replace(/\s+/g, " ");
    const r = !soPadroes && Object.hasOwn(EXATO, s) ? EXATO[s] : porPadrao(s);
    if (r === s) return texto;
    const i = texto.indexOf(nu);
    // o português separa com espaço onde o inglês usa vírgula ("pela frente do corpo")
    return (r.startsWith(",") ? "" : texto.slice(0, i)) + r + texto.slice(i + nu.length);
  }
  const t = (texto) => traduzir(texto, false);
  const semExato = (texto) => traduzir(texto, true);

  raiz.BsnI18n = {
    t,
    get idioma() { return idioma; },
    get locale() { return idioma === "en" ? "en-GB" : "pt-BR"; },   // números e datas exibidos
    original: (el) => el.textContent,
  };
  if (typeof document === "undefined") return;

  // ------------------------------------------------------------ página
  const ATRIBUTOS = ["title", "placeholder", "aria-label"];
  const guardados = new WeakMap();           // nó -> { chave: [original, traduzido] }; chave: "#" ou atributo
  const ignorado = (el) => !el || el.closest('script, style, [translate="no"]');

  function tratar(no, chave, ler, gravar, el) {
    const g = guardados.get(no) || {}, atual = ler(), par = g[chave];
    const original = par && par[1] === atual ? par[0] : atual;
    if (original == null) return;
    const novo = traduzir(original, !!el.closest('[data-i18n="nomes"]'));
    if (novo !== original) { g[chave] = [original, novo]; guardados.set(no, g); } else if (par) delete g[chave];
    if (novo !== atual) gravar(novo);
  }
  function texto(no) { if (!ignorado(no.parentElement)) tratar(no, "#", () => no.data, (v) => { no.data = v; }, no.parentElement); }
  function atributo(el, a) { if (!el.closest("[data-idioma]")) tratar(el, a, () => el.getAttribute(a), (v) => el.setAttribute(a, v), el); }
  function arvore(no) {
    if (no.nodeType === Node.TEXT_NODE) { texto(no); return; }
    if (no.nodeType !== Node.ELEMENT_NODE) return;
    const w = document.createTreeWalker(no, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = no; n; n = w.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) texto(n);
      else for (const a of ATRIBUTOS) if (n.hasAttribute(a)) atributo(n, a);
    }
  }
  // roda antes de o navegador desenhar: o texto em português não chega a aparecer
  const vigia = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "characterData") texto(m.target);
      else if (m.type === "attributes") atributo(m.target, m.attributeName);
      else for (const n of m.addedNodes) arvore(n);
    }
  });
  raiz.BsnI18n.original = (el) => [...el.childNodes].map((n) => {
    const p = (guardados.get(n) || {})["#"];
    return p && p[1] === n.data ? p[0] : n.textContent;
  }).join("");

  function aplicar(novo) {
    idioma = novo === "en" ? "en" : "pt";
    vigia.disconnect();
    document.documentElement.lang = idioma === "en" ? "en" : "pt-BR";
    for (const b of document.querySelectorAll("[data-idioma]")) {
      b.textContent = idioma === "en" ? "Português" : "English";
      b.title = idioma === "en" ? "Mudar a interface para português" : "Switch the interface to English";
      b.lang = idioma === "en" ? "pt-BR" : "en";
    }
    arvore(document.documentElement);        // em português, devolve os textos originais
    if (idioma === "en") vigia.observe(document.documentElement,
      { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
    raiz.dispatchEvent(new Event("bsn-idioma"));
  }
  const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
  const guardar = (v) => { try { localStorage.setItem(CHAVE, v); } catch { /* vale só até recarregar */ } };

  // ?lang= vira a preferência guardada e sai do endereço, para não desfazer uma troca feita depois
  const u = new URL(location.href), pedido = (u.searchParams.get("lang") || "").toLowerCase().slice(0, 2);
  if (pedido === "en" || pedido === "pt") {
    guardar(pedido);
    u.searchParams.delete("lang");
    try { history.replaceState(history.state, "", u); } catch { /* segue com o endereço como está */ }
  }
  aplicar(pedido === "en" || pedido === "pt" ? pedido : ler());
  document.addEventListener("click", (ev) => {
    if (!(ev.target instanceof Element) || !ev.target.closest("[data-idioma]")) return;
    const novo = idioma === "en" ? "pt" : "en";
    guardar(novo); aplicar(novo);
  });
  // as outras páginas abertas (e as abas de multi.html) acompanham
  raiz.addEventListener("storage", (ev) => { if (ev.key === CHAVE) aplicar(ev.newValue); });
})(typeof window !== "undefined" ? window : globalThis);
