# Orbitra | Control de Jornada

Prototipo funcional e independiente para presentar el concepto de Control de Jornada a RH y Dirección General.
Está pensado para incrustarse en una plataforma con módulos: no tiene barra lateral y se navega con tabs.

## Ejecutar localmente
Requiere Node.js 18 o superior.

```bash
npm install
npm run dev
```

Abrir la URL local que indique Vite. La cámara solo funciona en `localhost` o con HTTPS.

## Generar versión de publicación
```bash
npm run build
npm run preview
```

La carpeta `dist` contiene el sitio estático generado.

## Publicar en Vercel
1. Cargar este proyecto al repositorio GitHub `mdonato-sipser/orbitra-control-jornada-demo`.
2. En Vercel, seleccionar **Add New → Project** e importar ese repositorio.
3. Framework Preset: **Vite**. Build Command: `npm run build`. Output Directory: `dist`.
4. No configurar variables de entorno.

## Estructura
- `src/main.jsx`: estado general, roles, tabs e incidencias.
- `src/views.jsx`: pantallas (Mi jornada, Resumen, Equipo, Incidencias, Historial, Reportes, Ajustes).
- `src/Verify.jsx`: hoja de verificación con cámara (consentimiento, prueba de vida simulada, PIN).
- `src/Checador.jsx`: terminal de entrada compartida.
- `src/lib.js`: datos ficticios, cálculos y utilidades.
- `src/styles.css`: estilos del módulo.

## Tabs por rol
- Colaborador: Mi jornada, Historial, Incidencias.
- Responsable de área: Resumen, Equipo, Incidencias, Reportes.
- RH: Resumen, Equipo, Incidencias, Reportes, Terminal, Ajustes.
- Administrador: todas las anteriores más Mi jornada.

El selector "Ver como" de la barra superior solo existe para la demostración; en la plataforma real el rol vendría del usuario.

## Flujo de jornada
1. Entrada de jornada.
2. Salida a comer.
3. Regreso de comer.
4. Salida de jornada.

Cada movimiento se registra desde el botón principal: se abre la cámara, se simula la prueba de vida y la coincidencia, y se guarda el evento con su método (rostro o PIN). Las incidencias siguen un flujo demostrativo de autorización por Responsable de área y validación/cierre por RH.

## Alcance y advertencias
- Es una demostración con datos ficticios. No se conecta a servicios, usuarios, base de datos ni notificaciones reales.
- El reconocimiento facial es una simulación: no hay detección ni comparación real. La imagen no sale del dispositivo.
- El PIN de la demostración es `1234`.
- Los cambios se guardan en el navegador (localStorage) y las miniaturas de cámara solo viven en memoria.
- El máximo semanal por año (46, 44, 42 y 40 horas) es una referencia visual. No hay reglas de tolerancias, horas extra ni sellado de tiempo de servidor.
- Los textos de consentimiento y privacidad son ilustrativos; el aviso real debe revisarlo el área legal.
- No modificar ni conectar a la base de datos de producción de Orbitra.
