# El Pergamino Viviente — Mystic Live Scroll (v6.1)

Aplicación de escritorio para macOS (Electron + Express + Socket.IO) con overlay vertical 9:16 para TikTok LIVE, pergaminos animados, pluma de ave con escritura sincronizada, podio de likes, salón de donantes y panel de control dedicado.

## Iniciar (macOS)
1. Abre Terminal en la carpeta del proyecto.
2. Ejecuta:
   ```bash
   bash start
   ```
3. Se instalarán o verificarán automáticamente las dependencias (incluyendo Electron) y se abrirán dos ventanas:
   - **Control Panel:** conexión bajo demanda a TikTok LIVE, simulador de eventos, estadísticas y monitor de eventos.
   - **Overlay 9:16:** pergaminos animados en formato vertical.
4. Para cerrar limpiamente desde otra ventana de Terminal, ejecuta:
   ```bash
   bash stop
   ```
   (o pulsa **Quit** en el Control Panel).

## Conexión a TikTok LIVE
- Al iniciar la aplicación, TikTok permanece **desconectado**.
- En el **Control Panel**, puedes configurar el usuario de TikTok (por defecto `fran.tardencilla`) y pulsar **Connect** cuando tu LIVE esté activo.
- Pulsa **Disconnect** en cualquier momento para desconectarte sin cerrar el overlay.

## Modo servidor web (opcional)
Si deseas ejecutar solo el servidor local sin Electron:
```bash
npm run server
```
- Overlay: `http://127.0.0.1:3000/`
- Control Panel: `http://127.0.0.1:3000/control.html`

## Audio
El overlay utiliza archivos WAV locales en `public/assets/`. Puedes activar el sonido desde el botón **ACTIVAR SONIDO** en el overlay o **Unlock overlay sound** en el Control Panel.
