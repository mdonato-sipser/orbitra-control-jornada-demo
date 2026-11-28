# Orbitra | Control de Jornada

Prototipo funcional e independiente para presentar el concepto de Control de Jornada a RH y Dirección General.

## Ejecutar localmente
Requiere Node.js 18 o superior.

```bash
npm install
npm run dev
```

Abrir la URL local que indique Vite.

## Generar versión de publicación
```bash
npm run build
npm run preview
```

La carpeta `dist` contiene el sitio estático generado.

## Publicar en Vercel
1. Cargar este proyecto al repositorio GitHub `mdonato-sipser/orbitra-control-jornada-demo`.
2. En Vercel, seleccionar **Add New → Project** e importar ese repositorio.
3. Framework Preset: **Vite**.
4. Build Command: `npm run build`.
5. Output Directory: `dist`.
6. No configurar variables de entorno.
7. Publicar y compartir la URL resultante.

## Alcance y advertencias
- Es una demostración pública con datos ficticios.
- No se conecta a servicios, usuarios, base de datos ni notificaciones reales.
- Los cambios se mantienen en memoria durante la sesión y se reinician al recargar.
- No incluye autenticación biométrica real, geolocalización ni sellado de tiempo de servidor.
- No contiene reglas de tolerancias ni cálculo automático de retardos.
- No modificar ni conectar a la base de datos de producción de Orbitra.

## Flujo de jornada
1. Entrada de jornada.
2. Salida a comer.
3. Regreso de comer.
4. Salida de jornada.

Las incidencias siguen un flujo demostrativo de autorización por Responsable de área y validación/cierre por RH.